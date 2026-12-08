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
  requireAmount,
  logTransaction,
  creditUser,
  debitUser,
  transferFunds,
  LOW_BALANCE,
} from "../utils/money.js";
import { HttpError } from "../utils/http.js";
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
    return res.status(401).json({ message: "Invalid credentials" });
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

// Finds the customer and checks their password (staff act on the customer's behalf).
// Throws 400 / 404 / 401 so the client can show what went wrong.
const findCustomer = async (username, password) => {
  if (!isText(username)) throw new HttpError(400, "Enter the customer's username.");
  const user = await User.findOne({ username });
  if (!user) throw new HttpError(404, "No customer with that username.");
  if (password !== undefined) {
    if (!isText(password)) throw new HttpError(400, "Enter the customer's password.");
    if (!(await bcrypt.compare(password, user.password))) {
      throw new HttpError(401, "Wrong password.");
    }
  }
  return user;
};

export const balance = async (req, res) => {
  const { username, password } = req.body;
  const user = await findCustomer(username, password);
  res.json({
    message: `Current balance of ${user.username}`,
    balance: user.amount,
  });
};

export const deposite = async (req, res) => {
  const { amount, username } = req.body;
  const value = requireAmount(amount);
  if (!isText(username)) throw new HttpError(400, "Enter the customer's username.");

  const user = await creditUser(username, value);
  if (!user) throw new HttpError(404, "No customer with that username.");

  await logTransaction(username, value, "Credit");
  res.json({ message: "Deposit successful.", balance: user.amount });
};

export const withdraw = async (req, res) => {
  const { amount, username, password } = req.body;
  const value = requireAmount(amount);
  await findCustomer(username, password);

  const updated = await debitUser(username, value);
  if (!updated) throw new HttpError(422, LOW_BALANCE);

  await logTransaction(username, value, "Debit");
  res.json({ message: "Withdrawal successful.", balance: updated.amount });
};

export const transfer = async (req, res) => {
  const { senusername, password, recusername, amount } = req.body;
  await findCustomer(senusername, password);
  if (!isText(recusername)) {
    throw new HttpError(400, "Enter the receiver's username.");
  }
  const sent = await transferFunds(senusername, recusername, amount);
  res.json({
    message: `Transferred Rs. ${sent} from ${senusername} to ${recusername}.`,
    amount: sent,
  });
};

export const deleteAccount = async (req, res) => {
  const { username, password } = req.body;
  const user = await findCustomer(username, password);

  await user.deleteOne();
  await Transaction.deleteMany({ username });
  res.json({ message: `The account ${username} has been deleted.` });
};

export const transaction = async (req, res) => {
  const { username } = req.body;
  await findCustomer(username);
  const transactions = await Transaction.find({ username });
  res.json({ transactions });
};

// Admin emails a customer's history to the address on that customer's account.
export const emailTransaction = async (req, res) => {
  const { username } = req.body;
  await findCustomer(username);
  await emailHistory(username);
  res.json({ message: "Statement sent to the customer's email." });
};

// Admin edits any customer's contact details or username.
export const updateUserDetails = async (req, res) => {
  const { ousername } = req.body;
  await findCustomer(ousername);

  const result = await updateProfile(ousername, req.body);
  if (result.status === "exists") {
    throw new HttpError(409, "That username is already taken.");
  }
  res.json({ message: "Details updated." });
};

export const userDetail = async (req, res) => {
  const { username, password } = req.body;
  const user = await findCustomer(username, password);
  const { password: _hash, ...safeUser } = user.toObject();
  res.json({ user: safeUser });
};

export const allUsers = async (req, res) => {
  const users = await User.find().select("-password");
  const totalTransactions = await Transaction.countDocuments();
  res.json({
    users,
    totalUsers: users.length,
    totalTransactions,
  });
};

export const allTransactions = async (req, res) => {
  const transactions = await Transaction.find();
  res.json({ transactions });
};

export const logout = async (req, res) => {
  res.clearCookie("adminToken", cookieOptions);
  res.json({ message: "Logout successful" });
};

export const adminAuth = async (req, res) => {
  res.json({ message: "Authorized" });
};
