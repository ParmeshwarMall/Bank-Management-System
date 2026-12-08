import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import { HttpError } from "./http.js";

// Returns a positive number (max 2 decimals) or null when the input is invalid.
export const parseAmount = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 1e9) return null;
  return Math.round(n * 100) / 100;
};

// Like parseAmount, but throws a 400 the client can show.
export const requireAmount = (value) => {
  const amount = parseAmount(value);
  if (amount === null) {
    throw new HttpError(400, "Enter a valid amount greater than zero.");
  }
  return amount;
};

export const logTransaction = (username, amount, mode) => {
  const now = new Date();
  return Transaction.create({
    username,
    amount,
    mode,
    transdate: now.toISOString().split("T")[0], // YYYY-MM-DD
    transtime: now.toTimeString().split(" ")[0], // HH:MM:SS
  });
};

// Atomic add: returns the updated user, or null if the user doesn't exist.
export const creditUser = (username, amount) =>
  User.findOneAndUpdate({ username }, { $inc: { amount } }, { new: true });

// Atomic subtract that only succeeds when the balance is enough.
export const debitUser = (username, amount) =>
  User.findOneAndUpdate(
    { username, amount: { $gte: amount } },
    { $inc: { amount: -amount } },
    { new: true }
  );

export const LOW_BALANCE = "Your balance is too low for this.";

// Shared transfer used by both the admin and user controllers.
// Throws an HttpError when it can't go through; returns the amount sent otherwise.
export const transferFunds = async (from, to, rawAmount) => {
  const amount = requireAmount(rawAmount);
  if (from === to) {
    throw new HttpError(400, "You cannot send money to the same account.");
  }

  const receiver = await User.exists({ username: to });
  if (!receiver) throw new HttpError(404, "No customer with that username.");

  const debited = await debitUser(from, amount);
  if (!debited) throw new HttpError(422, LOW_BALANCE);

  const credited = await creditUser(to, amount);
  if (!credited) {
    // receiver vanished between the check and the credit: give the money back
    await creditUser(from, amount);
    throw new HttpError(404, "No customer with that username.");
  }

  await logTransaction(from, amount, "Debit");
  await logTransaction(to, amount, "Credit");
  return amount;
};
