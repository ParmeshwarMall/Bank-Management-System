import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import { sendMail } from "./mail.js";
import { statementEmail } from "./emails.js";

// Emails a user's transaction history to the address on their account.
// Returns false when the user doesn't exist.
export const emailHistory = async (username) => {
  const user = await User.findOne({ username });
  if (!user) return false;

  const transactions = await Transaction.find({ username });

  await sendMail({
    to: user.email,
    ...statementEmail({
      name: user.name,
      username: user.username,
      balance: user.amount,
      transactions,
    }),
  });
  return true;
};
