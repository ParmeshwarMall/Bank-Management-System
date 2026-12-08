import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import bcrypt from "bcryptjs";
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
  receiverPreview,
  toRupees,
  LOW_BALANCE,
} from "../utils/money.js";
import { emailHistory } from "../utils/history.js";
import { welcomeEmail } from "../utils/emails.js";
import { updateProfile } from "../utils/profile.js";
import { HttpError } from "../utils/http.js";
import { alertEmailChanged } from "../utils/alerts.js";
import { uniqueAccountNo } from "../utils/accountNumber.js";
import { readAccountForm, assertNotInUse, uploadPhotos } from "../utils/accountForm.js";
import { isText, requireText } from "../utils/validate.js";
import { sendCustomerCode, requireCustomerCode, maskEmail } from "../utils/staffActions.js";
import Application from "../models/applications.js";
import Deposit from "../models/deposits.js";
import Loan from "../models/loans.js";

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

// Admin opens an account for a customer: it is active at once, no approval needed.
// (Public sign-ups go through controllers/applications.js and wait for approval.)
export const form = async (req, res) => {
  const { fields, password } = readAccountForm(req.body, req.files);
  const openingBalance = parseOpeningBalance(req.body.amount);
  await assertNotInUse(fields);

  if (!(await verifyOtp("register", fields.email, req.body.otp))) {
    throw new HttpError(400, "Email verification failed or OTP expired");
  }

  const hashPass = await bcrypt.hash(password, 12);
  const photos = await uploadPhotos(req.files);

  const accountNo = await uniqueAccountNo((no) => User.exists({ accountNo: no }));
  await openAccountWithBalance(
    { ...fields, accountNo, password: hashPass, ...photos },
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

// Finds the customer by username. Staff are logged in as the admin, so a
// customer's password is never needed (or wanted): at the counter the customer
// is recognised by ID, and by the photo and signature we keep on record.
const findCustomer = async (username) => {
  if (!isText(username)) throw new HttpError(400, "Enter the customer's username.");
  const user = await User.findOne({ username });
  if (!user) throw new HttpError(404, "No customer with that username.");
  return user;
};

// What staff compare with the person standing in front of them.
const customerCard = (user) => ({
  name: user.name,
  username: user.username,
  accountEnd: user.accountNo ? user.accountNo.slice(-4) : "",
  image: user.image,
  signature: user.signature,
  status: user.status,
  frozen: Boolean(user.frozen),
});

// An account that still holds a deposit cannot be closed: the money would be stranded.
const assertNoActiveProducts = async (username) => {
  if (await Deposit.exists({ username, status: "active" })) {
    throw new HttpError(422, "This customer still has an active FD or RD. It must end or be closed first.");
  }
  if (await Loan.exists({ username, status: { $in: ["active", "pending"] } })) {
    throw new HttpError(422, "This customer still has a running loan or a loan application. It must be repaid or decided first.");
  }
};

export const balance = async (req, res) => {
  const user = await findCustomer(req.body.username);
  res.json({
    message: `Current balance of ${user.username}`,
    balance: toRupees(user.amount),
    customer: customerCard(user),
  });
};

// Step 1 of a counter action (withdraw, transfer, close, update): check it can
// work, then email the CUSTOMER a code for exactly this action. The customer
// reads the code out to the employee, who enters it in step 2.
export const requestCustomerOtp = async (req, res) => {
  const { action, username } = req.body;
  const user = await findCustomer(username);
  if (user.status === "closed") throw new HttpError(403, "This account is closed.");

  const details = { username };
  let summary;
  const needsMoney = () => {
    if (user.frozen) throw new HttpError(403, "This account is frozen. Please contact the bank.");
    const paise = requireAmount(req.body.amount);
    if (user.amount < paise) throw new HttpError(422, LOW_BALANCE);
    details.paise = paise;
    return paise;
  };

  switch (action) {
    case "withdraw":
      summary = `take Rs. ${toRupees(needsMoney())} out of your account`;
      break;
    case "transfer": {
      const paise = needsMoney();
      if (!isText(req.body.recusername)) {
        throw new HttpError(400, "Enter the receiver's account number or username.");
      }
      const to = await receiverPreview(req.body.recusername, { from: username, full: true });
      details.to = req.body.recusername.trim();
      summary = `send Rs. ${toRupees(paise)} from your account to ${to.displayName}`;
      break;
    }
    case "close":
      await assertNoActiveProducts(username);
      if (user.amount > 0) {
        throw new HttpError(422, `Pay out the remaining balance of Rs. ${toRupees(user.amount)} (Withdraw) before closing the account.`);
      }
      summary = "close your account";
      break;
    case "update":
      summary = "change your contact details";
      break;
    default:
      throw new HttpError(400, "Choose what the customer is authorising.");
  }

  await sendCustomerCode(action, details, summary);
  res.json({
    message: "A code has been emailed to the customer.",
    emailHint: maskEmail(user.email),
    customer: customerCard(user),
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
  const { amount, username, remarks, otp } = req.body;
  const paise = requireAmount(amount);
  await findCustomer(username);
  await requireCustomerCode("withdraw", { username, paise }, otp);

  const user = await withdrawFunds(username, paise, { remarks: requireRemarks(remarks) });
  res.json({ message: "Withdrawal successful.", balance: toRupees(user.amount) });
};

export const transfer = async (req, res) => {
  const { senusername, recusername, amount, remarks, otp } = req.body;
  const paise = requireAmount(amount);
  await findCustomer(senusername);
  if (!isText(recusername)) {
    throw new HttpError(400, "Enter the receiver's account number or username.");
  }
  await requireCustomerCode(
    "transfer",
    { username: senusername, to: recusername.trim(), paise },
    otp
  );

  const sent = await transferFunds(senusername, recusername, paise, requireRemarks(remarks));
  res.json({
    message: `Transferred Rs. ${toRupees(sent.amount)} from ${senusername} to ${sent.to}.`,
    amount: toRupees(sent.amount),
  });
};

// Closing keeps the account and its whole history, but nothing can be done with
// it any more. The balance must be paid out first.
export const closeAccount = async (req, res) => {
  const { username, otp } = req.body;
  const user = await findCustomer(username);

  if (user.status === "closed") throw new HttpError(409, "This account is already closed.");
  await assertNoActiveProducts(username);
  if (user.amount > 0) {
    throw new HttpError(
      422,
      `Pay out the remaining balance of Rs. ${toRupees(user.amount)} (Withdraw) before closing the account.`
    );
  }
  await requireCustomerCode("close", { username }, otp);

  user.status = "closed";
  user.closedAt = new Date();
  await user.save();
  res.json({ message: `The account ${username} has been closed.` });
};

// Freezing stops money going OUT (withdrawals and transfers). Money can still
// arrive, the customer can still log in and read their statement.
export const freezeAccount = async (req, res) => {
  const { username, reason } = req.body;
  const user = await findCustomer(username);
  const why = requireText(reason, "a reason", 200);

  if (user.status === "closed") throw new HttpError(409, "This account is closed.");
  if (user.frozen) throw new HttpError(409, "This account is already frozen.");

  user.frozen = true;
  user.frozenAt = new Date();
  user.frozenReason = why;
  await user.save();
  res.json({ message: `${username} is frozen. Nothing can be sent or paid out until it is unfrozen.` });
};

export const unfreezeAccount = async (req, res) => {
  const user = await findCustomer(req.body.username);
  if (!user.frozen) throw new HttpError(409, "This account is not frozen.");

  user.frozen = false;
  user.frozenAt = undefined;
  user.frozenReason = undefined;
  await user.save();
  res.json({ message: `${user.username} is unfrozen.` });
};

// Lets a customer back in after too many wrong passwords, without waiting.
export const unlockAccount = async (req, res) => {
  const user = await findCustomer(req.body.username);
  user.failedLogins = 0;
  user.lockUntil = undefined;
  await user.save();
  res.json({ message: `${user.username} can log in again.` });
};

// Staff see the full name of the receiver before a transfer is confirmed.
export const lookupReceiver = async (req, res) => {
  const { senusername, recusername } = req.body;
  const preview = await receiverPreview(recusername, { from: senusername, full: true });
  res.json({ receiver: preview });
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

// Admin edits any customer's contact details or username. Changing an email or
// phone number can be used to take over an account, so the customer must confirm.
export const updateUserDetails = async (req, res) => {
  const { ousername, otp } = req.body;
  await findCustomer(ousername);
  await requireCustomerCode("update", { username: ousername }, otp);
  const result = await updateProfile(ousername, req.body);
  if (result.emailChanged) alertEmailChanged(result.user, result.emailChanged);
  res.json({ message: "Details updated." });
};

export const userDetail = async (req, res) => {
  const user = await findCustomer(req.body.username);
  const { password: _hash, ...safeUser } = user.toJSON();
  res.json({ user: safeUser });
};

export const allUsers = async (req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: 1 });
  const totalTransactions = await Transaction.countDocuments();
  const pendingApplications = await Application.countDocuments({ status: "pending" });
  res.json({
    users,
    totalUsers: users.filter((u) => u.status === "active").length,
    totalTransactions,
    pendingApplications,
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
