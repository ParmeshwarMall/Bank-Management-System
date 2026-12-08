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
  requireRemarks,
  parseOpeningBalance,
  depositFunds,
  withdrawFunds,
  transferFunds,
  openAccountWithBalance,
  toRupees,
} from "../utils/money.js";
import { emailHistory } from "../utils/history.js";
import { welcomeEmail } from "../utils/emails.js";
import { updateProfile } from "../utils/profile.js";
import { HttpError } from "../utils/http.js";
import { accountTypes, genders } from "../utils/accountTypes.js";
import { uniqueAccountNo } from "../utils/accountNumber.js";
import {
  isText,
  requireText,
  requireEmail,
  requirePhone,
  requireAadhaar,
  requirePassword,
  requireOneOf,
} from "../utils/validate.js";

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

// Refuses a new account whose username, Aadhaar or PAN is already in use.
// Email is allowed to repeat: family members often share one address.
const assertNotInUse = async ({ username, aadhaar, pan }) => {
  if (await User.exists({ username })) {
    throw new HttpError(409, "That username is already taken.");
  }
  if (await User.exists({ aadhaar })) {
    throw new HttpError(409, "An account already uses this Aadhaar number.");
  }
  if (pan && (await User.exists({ pan }))) {
    throw new HttpError(409, "An account already uses this PAN.");
  }
};

// Shared by the admin "open account" form and the public registration form.
// Both need a server-verified email OTP. Only the admin may set an opening
// balance; public registrations always start with 0.
const createAccount = (isAdmin) => async (req, res) => {
  const b = req.body;
  const fields = {
    name: requireText(b.name, "the full name", 100),
    fname: requireText(b.fname, "the father's name", 100),
    dob: requireText(b.dob, "the date of birth", 20),
    gender: requireOneOf(b.gender, genders, "a gender"),
    email: requireEmail(b.email),
    contact: requirePhone(b.contact),
    aadhaar: requireAadhaar(b.aadhaar),
    pan: isText(b.pan) ? requireText(b.pan, "a PAN", 10).toUpperCase() : undefined,
    username: requireText(b.username, "a username", 40),
    acctype: requireOneOf(b.acctype, accountTypes, "an account type"),
    add: requireText(b.add, "an address", 200),
  };
  const password = requirePassword(b.password);
  const openingBalance = isAdmin ? parseOpeningBalance(b.amount) : 0;

  if (!req.files || !req.files.image || !req.files.signature) {
    throw new HttpError(400, "Image and Signature are required");
  }

  await assertNotInUse(fields);

  if (!(await verifyOtp("register", fields.email, b.otp))) {
    throw new HttpError(400, "Email verification failed or OTP expired");
  }

  const hashPass = await bcrypt.hash(password, 12);

  // Upload Image & Signature to Cloudinary
  const [image, signature] = await Promise.all([
    uploadToCloudinary(req.files.image[0].buffer, "BankManagementSystem_Image"),
    uploadToCloudinary(req.files.signature[0].buffer, "BankManagementSystem_Image"),
  ]);

  const accountNo = await uniqueAccountNo((no) => User.exists({ accountNo: no }));
  await openAccountWithBalance(
    { ...fields, accountNo, password: hashPass, image, signature },
    openingBalance
  );

  // Send Welcome Email (a mail failure must not undo a created account)
  try {
    await sendMail({
      to: fields.email,
      ...welcomeEmail({
        name: fields.name,
        username: fields.username,
        accountNo,
        acctype: fields.acctype,
        balance: toRupees(openingBalance),
      }),
    });
  } catch (mailErr) {
    console.error("Welcome email failed:", mailErr);
  }

  res.status(201).json({ message: "Account Open successfully", accountNo });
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
    balance: toRupees(user.amount),
  });
};

export const deposite = async (req, res) => {
  const { amount, username, remarks } = req.body;
  const paise = requireAmount(amount);
  if (!isText(username)) throw new HttpError(400, "Enter the customer's username.");

  const user = await depositFunds(username, paise, { remarks: requireRemarks(remarks) });
  res.json({ message: "Deposit successful.", balance: toRupees(user.amount) });
};

export const withdraw = async (req, res) => {
  const { amount, username, password, remarks } = req.body;
  const paise = requireAmount(amount);
  await findCustomer(username, password);

  const user = await withdrawFunds(username, paise, { remarks: requireRemarks(remarks) });
  res.json({ message: "Withdrawal successful.", balance: toRupees(user.amount) });
};

export const transfer = async (req, res) => {
  const { senusername, password, recusername, amount, remarks } = req.body;
  const paise = requireAmount(amount);
  await findCustomer(senusername, password);

  const sent = await transferFunds(senusername, recusername, paise, requireRemarks(remarks));
  res.json({
    message: `Transferred Rs. ${toRupees(sent.amount)} from ${senusername} to ${sent.to}.`,
    amount: toRupees(sent.amount),
  });
};

// Closing keeps the account and its whole history, but nothing can be done with
// it any more. The balance must be paid out first.
export const closeAccount = async (req, res) => {
  const { username, password } = req.body;
  const user = await findCustomer(username, password);

  if (user.status === "closed") throw new HttpError(409, "This account is already closed.");
  if (user.amount > 0) {
    throw new HttpError(
      422,
      `Pay out the remaining balance of Rs. ${toRupees(user.amount)} (Withdraw) before closing the account.`
    );
  }

  user.status = "closed";
  user.closedAt = new Date();
  await user.save();
  res.json({ message: `The account ${username} has been closed.` });
};

export const transaction = async (req, res) => {
  const { username } = req.body;
  await findCustomer(username);
  const transactions = await Transaction.find({ username }).sort({ createdAt: -1 });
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
  await updateProfile(ousername, req.body);
  res.json({ message: "Details updated." });
};

export const userDetail = async (req, res) => {
  const { username, password } = req.body;
  const user = await findCustomer(username, password);
  const { password: _hash, ...safeUser } = user.toJSON();
  res.json({ user: safeUser });
};

export const allUsers = async (req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: 1 });
  const totalTransactions = await Transaction.countDocuments();
  res.json({
    users,
    totalUsers: users.filter((u) => u.status === "active").length,
    totalTransactions,
  });
};

export const allTransactions = async (req, res) => {
  const transactions = await Transaction.find().sort({ createdAt: -1 });
  res.json({ transactions });
};

export const logout = async (req, res) => {
  res.clearCookie("adminToken", cookieOptions);
  res.json({ message: "Logout successful" });
};

export const adminAuth = async (req, res) => {
  res.json({ message: "Authorized" });
};
