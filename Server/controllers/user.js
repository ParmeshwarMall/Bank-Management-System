import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import bcrypt from "bcryptjs";
import { issueOtp, verifyOtp } from "../utils/otp.js";
import { cookieOptions } from "../utils/cookies.js";
import { transferFunds } from "../utils/money.js";
import { emailHistory } from "../utils/history.js";

const isText = (v) => typeof v === "string" && v.length > 0;

const setUserCookie = (res, username) => {
  const token = jwt.sign({ username }, process.env.SECRET_KEY, {
    expiresIn: "1h",
  });
  res.cookie("userToken", token, cookieOptions);
};

// Step 1 of login: check the password, then email an OTP.
// The OTP is stored (hashed) on the server and is NOT sent back to the browser.
export const loginOTP = async (req, res) => {
  const { username, userpassword } = req.body;
  if (!isText(username) || !isText(userpassword)) {
    return res.send("Invalid Username");
  }
  try {
    const userExist = await User.findOne({ username });
    if (!userExist) {
      return res.send("Invalid Username");
    }
    const isPassCrt = await bcrypt.compare(userpassword, userExist.password);
    if (!isPassCrt) {
      return res.send("Invalid Password");
    }
    await issueOtp("login", username, userExist.email);
    res.status(200).json({ message: "OTP sent successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

// Step 2 of login: password + the OTP that was emailed.
export const login = async (req, res) => {
  const { username, userpassword, otp } = req.body;
  if (!isText(username) || !isText(userpassword)) {
    return res.send("Invalid Username");
  }

  try {
    const userExist = await User.findOne({ username });
    if (!userExist) {
      return res.send("Invalid Username");
    }

    const isPassCrt = await bcrypt.compare(userpassword, userExist.password);
    if (!isPassCrt) {
      return res.send("Invalid Password");
    }

    if (!(await verifyOtp("login", username, otp))) {
      return res.send("Invalid OTP");
    }

    setUserCookie(res, username);
    return res.send("exist");
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const transaction = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      username: req.user.username,
    });
    res.json({ transactions, username: req.user.username });
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

// Emails the logged-in user their own history (username comes from the token).
export const emailTransaction = async (req, res) => {
  try {
    const sent = await emailHistory(req.user.username);
    if (!sent) return res.status(404).send("Invalid Username");
    res.send("Email send successfully");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to send email");
  }
};

export const transfer = async (req, res) => {
  const { recusername, amount } = req.body;
  if (!isText(recusername)) return res.send("Invalid Username");
  try {
    const message = await transferFunds(
      req.user.username,
      recusername,
      amount
    );
    res.send(message);
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const detail = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.user.username }).select(
      "-password"
    );
    res.send(user);
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

// The account being edited always comes from the login token, never the body.
export const updateDetails = async (req, res) => {
  const { nusername, email, contact, add } = req.body;
  const current = req.user.username;
  try {
    const user = await User.findOne({ username: current });
    if (!user) return res.send("Invalid");

    const rename = isText(nusername) && nusername !== current;
    if (rename && (await User.exists({ username: nusername }))) {
      return res.send("Username already exists");
    }

    if (rename) user.username = nusername;
    if (isText(email)) user.email = email;
    if (contact) user.contact = contact;
    if (isText(add)) user.add = add;
    await user.save();

    if (rename) {
      await Transaction.updateMany(
        { username: current },
        { username: nusername }
      );
      // the token holds the old username, so issue a new one
      setUserCookie(res, nusername);
    }
    res.send("Update details successfully");
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

// Forgot password, step 1: email an OTP to the account's address.
export const verifyUser = async (req, res) => {
  try {
    const { username } = req.body;
    const user = isText(username) && (await User.findOne({ username }));

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await issueOtp("reset", username, user.email);
    res.status(200).json({ message: "OTP sent successfully" });
  } catch (error) {
    console.error("Error sending OTP email:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Registration email verification (used by the public and admin account forms).
export const verifyEmail = async (req, res) => {
  try {
    const { email } = req.body;
    if (!isText(email)) {
      return res.status(400).json({ message: "Email is required" });
    }
    await issueOtp("register", email.toLowerCase(), email);
    res.status(200).json({ message: "OTP sent successfully" });
  } catch (error) {
    console.error("Error sending OTP email:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Lets the UI check an OTP before the final submit. Does not use the OTP up.
export const checkOtp = async (req, res) => {
  const { purpose, key, otp } = req.body;
  if (!["reset", "register"].includes(purpose) || !isText(key)) {
    return res.status(400).json({ valid: false });
  }
  const k = purpose === "register" ? key.toLowerCase() : key;
  const valid = await verifyOtp(purpose, k, otp, { consume: false });
  res.json({ valid });
};

// Forgot password, step 2: needs the emailed OTP, checked on the server.
export const passwordChange = async (req, res) => {
  const { username, password, otp } = req.body;
  if (!isText(username) || !isText(password)) {
    return res.send("Invalid username");
  }
  if (password.length < 6) {
    return res.send("Password must be at least 6 characters");
  }
  try {
    const user = await User.findOne({ username });
    if (!user) return res.send("Invalid username");

    if (!(await verifyOtp("reset", username, otp))) {
      return res.send("Invalid or expired OTP");
    }

    user.password = await bcrypt.hash(password, 12);
    await user.save();
    res.send("Password change successfully!");
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const logout = async (req, res) => {
  res.clearCookie("userToken", cookieOptions);
  return res.json({ message: "Logout successful" });
};

export const userAuth = async (req, res) => {
  res.status(200).json({ message: "Authorized" });
};
