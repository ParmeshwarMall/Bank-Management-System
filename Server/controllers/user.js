import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import bcrypt from "bcryptjs";
import { issueOtp, verifyOtp } from "../utils/otp.js";
import { cookieOptions } from "../utils/cookies.js";
import { transferFunds } from "../utils/money.js";
import { emailHistory } from "../utils/history.js";
import { updateProfile } from "../utils/profile.js";
import { HttpError } from "../utils/http.js";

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
  });
  res.json({ transactions, username: req.user.username });
};

// Emails the logged-in user their own history (username comes from the token).
export const emailTransaction = async (req, res) => {
  const sent = await emailHistory(req.user.username);
  if (!sent) throw new HttpError(404, "Account not found.");
  res.json({ message: "Statement sent to your registered email." });
};

export const transfer = async (req, res) => {
  const { recusername, amount } = req.body;
  if (!isText(recusername)) {
    throw new HttpError(400, "Enter the receiver's username.");
  }
  const sent = await transferFunds(req.user.username, recusername, amount);
  res.json({ message: `Sent Rs. ${sent} to ${recusername}.`, amount: sent });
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
  if (result.status === "invalid") {
    throw new HttpError(404, "Account not found.");
  }
  if (result.status === "exists") {
    throw new HttpError(409, "That username is already taken.");
  }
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
  const { email } = req.body;
  if (!isText(email)) throw new HttpError(400, "Enter an email address.");

  await issueOtp("register", email.toLowerCase(), email);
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
  if (!isText(username) || !isText(password)) {
    throw new HttpError(400, "Enter your username and a new password.");
  }
  if (password.length < 6) {
    throw new HttpError(400, "Password must be at least 6 characters.");
  }
  const user = await User.findOne({ username });
  if (!user) throw new HttpError(404, "No account with that username.");

  if (!(await verifyOtp("reset", username, otp))) {
    throw new HttpError(401, "Invalid or expired OTP");
  }

  user.password = await bcrypt.hash(password, 12);
  await user.save();
  res.json({ message: "Password changed." });
};

export const logout = async (req, res) => {
  res.clearCookie("userToken", cookieOptions);
  res.json({ message: "Logout successful" });
};

export const userAuth = async (req, res) => {
  res.json({ message: "Authorized" });
};
