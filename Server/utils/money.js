import User from "../models/users.js";
import Transaction from "../models/transactions.js";

// Returns a positive number (max 2 decimals) or null when the input is invalid.
export const parseAmount = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 1e9) return null;
  return Math.round(n * 100) / 100;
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

// Shared transfer used by both the admin and user controllers.
// Returns the message string the client already knows how to display.
export const transferFunds = async (from, to, rawAmount) => {
  const amount = parseAmount(rawAmount);
  if (amount === null) return "Invalid amount";
  if (from === to) return "Sender and receiver cannot be same";

  const receiver = await User.exists({ username: to });
  if (!receiver) return "Invalid Username";

  const debited = await debitUser(from, amount);
  if (!debited) return "Your current balance is low to complete this transaction";

  const credited = await creditUser(to, amount);
  if (!credited) {
    // receiver vanished between the check and the credit: give the money back
    await creditUser(from, amount);
    return "Invalid Username";
  }

  await logTransaction(from, amount, "Debit");
  await logTransaction(to, amount, "Credit");
  return "Money transfer successfully";
};
