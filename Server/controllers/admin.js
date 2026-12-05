import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import bcrypt from "bcryptjs";
import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";
import { sendMail } from "../utils/mail.js";
import { verifyOtp } from "../utils/otp.js";
import { cookieOptions } from "../utils/cookies.js";
import {
  parseAmount,
  logTransaction,
  creditUser,
  debitUser,
  transferFunds,
} from "../utils/money.js";
import { emailHistory } from "../utils/history.js";
import { welcomeEmail } from "../utils/emails.js";
import { updateProfile } from "../utils/profile.js";

const isText = (v) => typeof v === "string" && v.length > 0;

// Compares two strings without leaking timing information.
const safeEqual = (a, b) => {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

export const login = async (req, res) => {
  const { id, password } = req.body;
  const adminId = process.env.ADMIN_ID;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminId || !adminPassword) {
    console.error("ADMIN_ID / ADMIN_PASSWORD are not set in the environment");
    return res.status(500).json({ message: "Admin login is not configured" });
  }

  if (
    isText(id) &&
    isText(password) &&
    safeEqual(id, adminId) &&
    safeEqual(password, adminPassword)
  ) {
    const token = jwt.sign({ id: "admin" }, process.env.SECRET_KEY, {
      expiresIn: "1h",
    });

    res.cookie("adminToken", token, cookieOptions);

    return res.json({ message: "Login successful" });
  } else {
    return res.json({ message: "Invalid credentials" });
  }
};

const uploadToCloudinary = (fileBuffer, folderName) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: folderName },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

// Shared by the admin "open account" form and the public registration form.
// Both need a server-verified email OTP. Only the admin may set an opening
// balance; public registrations always start with 0.
const createAccount = (isAdmin) => async (req, res) => {
  try {
    const {
      name,
      fname,
      dob,
      email,
      contact,
      aadhaar,
      pan,
      username,
      password,
      acctype,
      amount,
      add,
      otp,
    } = req.body;

    if (!isText(username) || !isText(password) || !isText(email)) {
      return res
        .status(400)
        .json({ message: "Username, password and email are required" });
    }

    if (!req.files || !req.files.image || !req.files.signature) {
      return res
        .status(400)
        .json({ message: "Image and Signature are required" });
    }

    let openingBalance = 0;
    if (isAdmin && amount !== undefined && amount !== "") {
      openingBalance = Number(amount);
      if (!Number.isFinite(openingBalance) || openingBalance < 0) {
        return res.status(400).json({ message: "Invalid opening amount" });
      }
    }

    const userExist = await User.findOne({ username });
    if (userExist) {
      return res.status(400).json({ message: "Username already exists" });
    }

    if (!(await verifyOtp("register", email.toLowerCase(), otp))) {
      return res
        .status(400)
        .json({ message: "Email verification failed or OTP expired" });
    }

    const hashPass = await bcrypt.hash(password, 12);

    // Upload Image & Signature to Cloudinary
    const imageUrl = await uploadToCloudinary(
      req.files.image[0].buffer,
      "BankManagementSystem_Image"
    );
    const signatureUrl = await uploadToCloudinary(
      req.files.signature[0].buffer,
      "BankManagementSystem_Image"
    );

    // Save User Data in MongoDB
    const newUser = new User({
      name,
      fname,
      dob,
      email,
      contact,
      aadhaar,
      pan,
      username,
      password: hashPass,
      image: imageUrl,
      signature: signatureUrl,
      acctype,
      amount: openingBalance,
      add,
    });

    await newUser.save();

    if (openingBalance > 0) {
      await logTransaction(username, openingBalance, "Credit");
    }

    // Send Welcome Email (a mail failure must not undo a created account)
    try {
      await sendMail({
        to: email,
        ...welcomeEmail({
          name,
          username,
          acctype,
          balance: openingBalance,
        }),
      });
    } catch (mailErr) {
      console.error("Welcome email failed:", mailErr);
    }

    res.status(201).json({
      message: "Account Open successfully",
    });
  } catch (err) {
    console.error("Error processing form submission:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const form = createAccount(true);
export const register = createAccount(false);

export const balance = async (req, res) => {
  const { username, password } = req.body;
  if (!isText(username) || !isText(password)) {
    return res.send("Invalid Username");
  }
  try {
    const user = await User.findOne({ username: username });
    if (user) {
      const isPassCrt = await bcrypt.compare(password, user.password);
      if (isPassCrt) {
        const amount = user.amount;
        res.send("Your current amount is: " + amount.toString());
      } else {
        res.send("Invalid Password");
      }
    } else {
      res.send("Invalid Username");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const deposite = async (req, res) => {
  const { amount, username } = req.body;
  if (!isText(username)) return res.send("InvalidU");
  const value = parseAmount(amount);
  if (value === null) return res.status(400).send("Invalid amount");
  try {
    const user = await creditUser(username, value);
    if (user) {
      await logTransaction(username, value, "Credit");
      res.send(user.amount.toString());
    } else {
      res.send("InvalidU");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const withdraw = async (req, res) => {
  const { amount, username, password } = req.body;
  if (!isText(username) || !isText(password)) {
    return res.send("Invalid Username");
  }
  const value = parseAmount(amount);
  if (value === null) return res.send("Invalid amount");
  try {
    const user = await User.findOne({ username: username });
    if (user) {
      const isPassCrt = await bcrypt.compare(password, user.password);
      if (isPassCrt) {
        const updated = await debitUser(username, value);
        if (updated) {
          await logTransaction(username, value, "Debit");
          res.send(
            "Withdraw Successfully. Your current amount is: " +
              updated.amount.toString()
          );
        } else {
          res.send("Your balance is less than withdraw amount");
        }
      } else {
        res.send("Invalid Password");
      }
    } else {
      res.send("Invalid Username");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const transfer = async (req, res) => {
  const { senusername, password, recusername, amount } = req.body;
  if (!isText(senusername) || !isText(password) || !isText(recusername)) {
    return res.send("Invalid Username");
  }
  try {
    const sen = await User.findOne({ username: senusername });
    if (!sen) return res.send("Invalid Username");

    const isPassCrt = await bcrypt.compare(password, sen.password);
    if (!isPassCrt) return res.send("Invalid Password");

    res.send(await transferFunds(senusername, recusername, amount));
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const deleteAccount = async (req, res) => {
  const { username, password } = req.body;
  if (!isText(username) || !isText(password)) {
    return res.send("Invalid Username");
  }
  try {
    const user = await User.findOne({ username: username });
    if (user) {
      const isPassCrt = await bcrypt.compare(password, user.password);
      if (isPassCrt) {
        await user.deleteOne();
        await Transaction.deleteMany({ username: username });
        res.send("Account delete successfully");
      } else {
        res.send("Invalid Password");
      }
    } else {
      res.send("Invalid Username");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const transaction = async (req, res) => {
  const { username } = req.body;
  if (!isText(username)) return res.send("InvalidU");
  try {
    const transaction = await Transaction.find({ username: username });
    res.send(transaction);
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

// Admin emails a customer's history to the address on that customer's account.
export const emailTransaction = async (req, res) => {
  const { username } = req.body;
  if (!isText(username)) return res.status(404).send("Invalid Username");
  try {
    const sent = await emailHistory(username);
    if (!sent) return res.status(404).send("Invalid Username");
    res.send("Email send successfully");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to send email");
  }
};

// Admin edits any customer's contact details or username.
export const updateUserDetails = async (req, res) => {
  const { ousername } = req.body;
  if (!isText(ousername)) return res.send("Invalid");
  try {
    const result = await updateProfile(ousername, req.body);
    if (result.status === "invalid") return res.send("Invalid");
    if (result.status === "exists") return res.send("Username already exists");
    res.send("Update details successfully");
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const userDetail = async (req, res) => {
  const { username, password } = req.body;
  if (!isText(username) || !isText(password)) return res.send("InvalidU");
  try {
    const user = await User.findOne({ username: username });
    if (user) {
      const isPassCrt = await bcrypt.compare(password, user.password);
      if (isPassCrt) {
        const { password: _hash, ...safeUser } = user.toObject();
        res.send(safeUser);
      } else {
        res.send("InvalidP");
      }
    } else {
      res.send("InvalidU");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("An error occurred. Please try again later.");
  }
};

export const allUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    const totalTransactions = await Transaction.countDocuments();
    res.json({
      users,
      totalUsers: users.length,
      totalTransactions,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "An error occurred" });
  }
};

export const allTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find();
    res.json(transactions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "An error occurred" });
  }
};

export const logout = async (req, res) => {
  res.clearCookie("adminToken", cookieOptions);

  return res.json({ message: "Logout successful" });
};

export const adminAuth = async (req, res) => {
  res.status(200).json({ message: "Authorized" });
};
