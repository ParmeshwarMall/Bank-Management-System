import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import bcrypt from "bcryptjs";
import { issueOtp, verifyOtp } from "../utils/otp.js";
import { cookieOptions } from "../utils/cookies.js";
import { transferFunds, requireAmount, requireRemarks, toRupees } from "../utils/money.js";
import { emailHistory } from "../utils/history.js";
import { updateProfile } from "../utils/profile.js";
import { HttpError } from "../utils/http.js";
import { requirePassword, requireEmail } from "../utils/validate.js";

const isText = (v) => typeof v === "string" && v.length > 0;

const setUserCookie = (res, username) => {
  const token = jwt.sign({ username }, process.env.SECRET_KEY, {
    expiresIn: "1h",
  });
  res.cookie("userToken", token, cookieOptions);
};

// Finds the customer and checks the password. Throws 401 when either is wrong.
const verifyCredentials = async (username, password) => {
  if (!isText(username) || !isText(password)) {
    throw new HttpError(401, "Invalid username");
  }
  const user = await User.findOne({ username });
  if (!user) throw new HttpError(401, "Invalid username");
  if (!(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, "Invalid password");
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
  await verifyCredentials(username, userpassword);

  if (!(await verifyOtp("login", username, otp))) {
    throw new HttpError(401, "Invalid or expired OTP");
  }

  setUserCookie(res, username);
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
  await user.save();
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
  res.json({ message: "Your password has been changed." });
};

export const logout = async (req, res) => {
  res.clearCookie("userToken", cookieOptions);
  res.json({ message: "Logout successful" });
};

export const userAuth = async (req, res) => {
  res.json({ message: "Authorized" });
};
