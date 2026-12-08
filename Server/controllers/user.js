import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Application from "../models/applications.js";
import Transaction from "../models/transactions.js";
import bcrypt from "bcryptjs";
import { issueOtp, verifyOtp } from "../utils/otp.js";
import { cookieOptions } from "../utils/cookies.js";
import { transferFunds, receiverPreview, requireAmount, requireRemarks, toRupees } from "../utils/money.js";
import { emailHistory } from "../utils/history.js";
import { updateProfile } from "../utils/profile.js";
import { HttpError } from "../utils/http.js";
import {
  alertLogin,
  alertLocked,
  alertPasswordChanged,
  alertEmailChanged,
} from "../utils/alerts.js";
import { requirePassword, requireEmail } from "../utils/validate.js";

const isText = (v) => typeof v === "string" && v.length > 0;

const setUserCookie = (res, username) => {
  const token = jwt.sign({ username }, process.env.SECRET_KEY, {
    expiresIn: "1h",
  });
  res.cookie("userToken", token, cookieOptions);
};

const MAX_WRONG_PASSWORDS = 5;
const LOCK_MINUTES = 15;

// Someone who applied online has no account yet. If they know the password they
// chose, tell them where their application stands instead of "invalid username".
const applicantStatus = async (username, password) => {
  const app = await Application.findOne({ username, status: { $in: ["pending", "rejected"] } }).sort({ createdAt: -1 });
  if (!app || !(await bcrypt.compare(password, app.password))) return null;
  return app.status === "pending"
    ? new HttpError(403, "Your application is waiting for approval. We will email you when it is reviewed.")
    : new HttpError(403, `Your application was not approved. Reason: ${app.reason}`);
};

// A wrong password counts. After MAX_WRONG_PASSWORDS in a row the login is
// locked for LOCK_MINUTES, even for the right password.
const wrongPassword = async (user) => {
  const updated = await User.findOneAndUpdate(
    { _id: user._id },
    { $inc: { failedLogins: 1 } },
    { new: true }
  );
  if (updated.failedLogins >= MAX_WRONG_PASSWORDS) {
    await User.updateOne(
      { _id: user._id },
      { $set: { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) } }
    );
    alertLocked(updated, LOCK_MINUTES);
    return new HttpError(423, `Too many wrong passwords. This account is locked for ${LOCK_MINUTES} minutes.`);
  }
  const left = MAX_WRONG_PASSWORDS - updated.failedLogins;
  return new HttpError(401, `Invalid password. ${left} ${left === 1 ? "try" : "tries"} left before the account is locked.`);
};

// Finds the customer and checks the password. Throws 401 when either is wrong,
// 423 while the account is locked and 403 when it cannot be used.
const verifyCredentials = async (username, password) => {
  if (!isText(username) || !isText(password)) {
    throw new HttpError(401, "Invalid username");
  }
  const user = await User.findOne({ username });
  if (!user) throw (await applicantStatus(username, password)) ?? new HttpError(401, "Invalid username");

  if (user.lockUntil && user.lockUntil > new Date()) {
    const minutes = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw new HttpError(423, `Too many wrong passwords. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`);
  }
  if (!(await bcrypt.compare(password, user.password))) throw await wrongPassword(user);

  if (user.failedLogins || user.lockUntil) {
    await User.updateOne({ _id: user._id }, { $set: { failedLogins: 0 }, $unset: { lockUntil: 1 } });
  }
  if (user.status === "closed") throw new HttpError(403, "This account is closed.");
  return user;
};

// Step 1 of login: check the password, then email an OTP.
// The OTP is stored (hashed) on the server and is NOT sent back to the browser.
export const loginOTP = async (req, res) => {
  const { username, userpassword } = req.body;
  const user = await verifyCredentials(username, userpassword);
  await issueOtp("login", username, user.email);
  res.json({ message: "OTP sent successfully" });
};

// Step 2 of login: password + the OTP that was emailed.
export const login = async (req, res) => {
  const { username, userpassword, otp } = req.body;
  const user = await verifyCredentials(username, userpassword);

  if (!(await verifyOtp("login", username, otp))) {
    throw new HttpError(401, "Invalid or expired OTP");
  }

  setUserCookie(res, username);
  alertLogin(user, { ip: req.ip, agent: req.get("user-agent") });
  res.json({ message: "Login successful" });
};

export const transaction = async (req, res) => {
  const transactions = await Transaction.find({
    username: req.user.username,
  }).sort({ createdAt: -1 });
  res.json({ transactions, username: req.user.username });
};

// Emails the logged-in user their own history (username comes from the token).
export const emailTransaction = async (req, res) => {
  const sent = await emailHistory(req.user.username);
  if (!sent) throw new HttpError(404, "Account not found.");
  res.json({ message: "Statement sent to your registered email." });
};

export const transfer = async (req, res) => {
  const { recusername, amount, remarks } = req.body;
  const paise = requireAmount(amount);
  const sent = await transferFunds(
    req.user.username,
    recusername, // a username or a 12-digit account number
    paise,
    requireRemarks(remarks)
  );
  res.json({
    message: `Sent Rs. ${toRupees(sent.amount)} to ${sent.to}.`,
    amount: toRupees(sent.amount),
  });
};

// Before money is sent: who owns this account number or username?
export const lookupReceiver = async (req, res) => {
  const preview = await receiverPreview(req.body.recusername, { from: req.user.username });
  res.json({ receiver: preview });
};

export const detail = async (req, res) => {
  const user = await User.findOne({ username: req.user.username }).select(
    "-password"
  );
  if (!user) throw new HttpError(404, "Account not found.");
  res.json({ user });
};

// The account being edited always comes from the login token, never the body.
export const updateDetails = async (req, res) => {
  const result = await updateProfile(req.user.username, req.body);
  // the token holds the old username, so issue a new one
  if (result.renamed) setUserCookie(res, result.username);
  if (result.emailChanged) alertEmailChanged(result.user, result.emailChanged);
  res.json({ message: "Your details have been updated." });
};

// Forgot password, step 1: email an OTP to the account's address.
export const verifyUser = async (req, res) => {
  const { username } = req.body;
  const user = isText(username) && (await User.findOne({ username }));
  if (!user) throw new HttpError(404, "No account with that username.");

  await issueOtp("reset", username, user.email);
  res.json({ message: "OTP sent successfully" });
};

// Registration email verification (used by the public and admin account forms).
export const verifyEmail = async (req, res) => {
  const email = requireEmail(req.body.email);

  await issueOtp("register", email, email);
  res.json({ message: "OTP sent successfully" });
};

// Lets the UI check an OTP before the final submit. Does not use the OTP up.
export const checkOtp = async (req, res) => {
  const { purpose, key, otp } = req.body;
  if (!["reset", "register"].includes(purpose) || !isText(key)) {
    throw new HttpError(400, "The request could not be read.");
  }
  const k = purpose === "register" ? key.toLowerCase() : key;
  const valid = await verifyOtp(purpose, k, otp, { consume: false });
  res.json({ valid });
};

// Forgot password, step 2: needs the emailed OTP, checked on the server.
export const passwordChange = async (req, res) => {
  const { username, password, otp } = req.body;
  if (!isText(username)) throw new HttpError(400, "Enter your username.");
  requirePassword(password);
  const user = await User.findOne({ username });
  if (!user) throw new HttpError(404, "No account with that username.");

  if (!(await verifyOtp("reset", username, otp))) {
    throw new HttpError(401, "Invalid or expired OTP");
  }

  user.password = await bcrypt.hash(password, 12);
  // the real owner proved themselves with the emailed code: lift any lock
  user.failedLogins = 0;
  user.lockUntil = undefined;
  await user.save();
  alertPasswordChanged(user);
  res.json({ message: "Password changed." });
};

// A logged-in customer changes their own password: needs the current one.
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!isText(currentPassword)) {
    throw new HttpError(400, "Enter your current password.");
  }
  requirePassword(newPassword);
  if (newPassword === currentPassword) {
    throw new HttpError(400, "Choose a password different from the current one.");
  }

  const user = await User.findOne({ username: req.user.username });
  if (!user) throw new HttpError(404, "Account not found.");
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(401, "Your current password is wrong.");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  alertPasswordChanged(user);
  res.json({ message: "Your password has been changed." });
};

export const logout = async (req, res) => {
  res.clearCookie("userToken", cookieOptions);
  res.json({ message: "Logout successful" });
};

export const userAuth = async (req, res) => {
  res.json({ message: "Authorized" });
};
