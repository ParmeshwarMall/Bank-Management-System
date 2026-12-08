import crypto from "crypto";
import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import { HttpError } from "./http.js";
import { runAtomic } from "./db.js";
import { isAccountNo } from "./accountNumber.js";

// Money in the database is whole paise. These two convert at the edges.
export const toRupees = (paise) => paise / 100;

// "10", "10.5" and "10.50" are fine; "10.555", "-3", "1e3" and "abc" are not.
// Returns paise, or null when the input is not a valid positive amount.
export const parseAmount = (value) => {
  const text = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [rupees, paise = ""] = text.split(".");
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
  if (total <= 0 || total > 1e11) return null; // up to Rs. 100 crore at a time
  return total;
};

// Like parseAmount, but throws a 400 the client can show.
export const requireAmount = (value) => {
  const paise = parseAmount(value);
  if (paise === null) {
    throw new HttpError(
      400,
      "Enter a valid amount greater than zero, with at most 2 decimal places."
    );
  }
  return paise;
};

export const requireRemarks = (value) => {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new HttpError(400, "Remarks must be text.");
  const v = value.trim();
  if (v.length > 100) throw new HttpError(400, "Remarks can be at most 100 characters.");
  return v;
};

export const LOW_BALANCE = "Your balance is too low for this.";

// Date and time shown on statements, always in India time.
const stamp = () => {
  const now = new Date();
  return {
    transdate: now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), // YYYY-MM-DD
    transtime: now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }),
  };
};

const newTxnId = () =>
  `TXN${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

const addTransaction = (session, fields) =>
  Transaction.create([{ txnId: newTxnId(), ...stamp(), ...fields }], { session });

// Why an update that matched nothing failed: the account does not exist, or is closed.
const accountProblem = async (username, session) => {
  const user = await User.findOne({ username }).session(session).select("status");
  if (!user) return new HttpError(404, "No customer with that username.");
  if (user.status === "closed") return new HttpError(403, "This account is closed.");
  return null;
};

// Adds money to an account (a deposit, or an account's opening balance).
// Returns the updated user (balance in paise).
export const depositFunds = async (username, paise, { remarks = "", type = "Deposit" } = {}) =>
  runAtomic(async (session) => {
    const user = await User.findOneAndUpdate(
      { username, status: "active" },
      { $inc: { amount: paise } },
      { new: true, session }
    );
    if (!user) throw (await accountProblem(username, session)) ?? new HttpError(404, "No customer with that username.");

    await addTransaction(session, {
      username,
      amount: paise,
      mode: "Credit",
      type,
      remarks,
      balanceAfter: user.amount,
    });
    return user;
  });

// Takes money out of an account, only if the balance is enough.
export const withdrawFunds = async (username, paise, { remarks = "" } = {}) =>
  runAtomic(async (session) => {
    const user = await User.findOneAndUpdate(
      { username, status: "active", amount: { $gte: paise } },
      { $inc: { amount: -paise } },
      { new: true, session }
    );
    if (!user) {
      throw (await accountProblem(username, session)) ?? new HttpError(422, LOW_BALANCE);
    }

    await addTransaction(session, {
      username,
      amount: paise,
      mode: "Debit",
      type: "Withdrawal",
      remarks,
      balanceAfter: user.amount,
    });
    return user;
  });

// The receiver can be given as a username or as a 12-digit account number.
const findReceiver = async (identifier) => {
  if (typeof identifier !== "string" || !identifier.trim()) {
    throw new HttpError(400, "Enter the receiver's account number or username.");
  }
  const id = identifier.trim();
  const receiver = await User.findOne(
    isAccountNo(id) ? { accountNo: id } : { username: id }
  ).select("username status");
  if (!receiver) throw new HttpError(404, "No customer with that account number or username.");
  return receiver;
};

// Moves money between two accounts as ONE unit: the debit, the credit and both
// statement lines all happen, or none of them do. Returns { amount, to }.
export const transferFunds = async (from, identifier, paise, remarks = "") => {
  const receiver = await findReceiver(identifier);
  if (receiver.username === from) {
    throw new HttpError(400, "You cannot send money to the same account.");
  }
  if (receiver.status === "closed") {
    throw new HttpError(422, "The receiving account is closed.");
  }

  await runAtomic(async (session) => {
    const sender = await User.findOneAndUpdate(
      { username: from, status: "active", amount: { $gte: paise } },
      { $inc: { amount: -paise } },
      { new: true, session }
    );
    if (!sender) {
      throw (await accountProblem(from, session)) ?? new HttpError(422, LOW_BALANCE);
    }

    const credited = await User.findOneAndUpdate(
      { _id: receiver._id, status: "active" },
      { $inc: { amount: paise } },
      { new: true, session }
    );
    if (!credited) throw new HttpError(422, "The receiving account is closed.");

    await addTransaction(session, {
      username: from,
      amount: paise,
      mode: "Debit",
      type: "Transfer",
      counterparty: receiver.username,
      remarks,
      balanceAfter: sender.amount,
    });
    await addTransaction(session, {
      username: receiver.username,
      amount: paise,
      mode: "Credit",
      type: "Transfer",
      counterparty: from,
      remarks,
      balanceAfter: credited.amount,
    });
  });

  return { amount: paise, to: receiver.username };
};

// Creates a customer and, if they open with money, the first statement line,
// together or not at all.
export const openAccountWithBalance = (doc, paise) =>
  runAtomic(async (session) => {
    const [user] = await User.create([{ ...doc, amount: paise }], { session });
    if (paise > 0) {
      await addTransaction(session, {
        username: doc.username,
        amount: paise,
        mode: "Credit",
        type: "Opening deposit",
        balanceAfter: paise,
      });
    }
    return user;
  });

// Opening balance for a new account: empty means 0; otherwise a valid amount or 0.
export const parseOpeningBalance = (value) => {
  const text = String(value ?? "").trim();
  if (text === "") return 0;
  if (/^0+(\.0{1,2})?$/.test(text)) return 0;
  const paise = parseAmount(text);
  if (paise === null) throw new HttpError(400, "Enter a valid opening balance.");
  return paise;
};
