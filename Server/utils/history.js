import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import { sendMail } from "./mail.js";

// Emails a user's transaction history to the address on their account.
// Returns false when the user doesn't exist.
export const emailHistory = async (username) => {
  const user = await User.findOne({ username });
  if (!user) return false;

  const transactions = await Transaction.find({ username });
  const rows = transactions
    .map(
      (i) => `
            <tr>
                <td>${i.amount}</td>
                <td>${i.mode}</td>
                <td>${i.transdate}</td>
                <td>${i.transtime}</td>
            </tr>`
    )
    .join("");

  await sendMail({
    to: user.email,
    subject: "Hello from Bharat Bank",
    html: `
                <h2> Transaction History </h2>
                <table border="3">
                    <thead>
                        <tr>
                            <th>Amount</th>
                            <th>Mode</th>
                            <th>Date</th>
                            <th>Time</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                </table>`,
  });
  return true;
};
