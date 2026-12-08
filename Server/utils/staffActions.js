import User from "../models/users.js";
import { issueOtp, verifyOtp } from "./otp.js";
import { HttpError } from "./http.js";

// Money-moving or account-changing actions that staff do at the counter. The
// customer proves they are there by reading out a code emailed to THEM. The
// code is tied to the exact action (who, how much, to whom), so a code given
// for Rs. 500 cannot be used for Rs. 50,000.

const purposeOf = (action) => `staff-${action}`;

// The text the key is built from. Amounts are in paise.
export const actionKey = (action, d) => {
  switch (action) {
    case "withdraw":
      return `${d.username}:${d.paise}`;
    case "transfer":
      return `${d.username}:${d.to}:${d.paise}`;
    default: // close, update
      return d.username;
  }
};

// Emails the customer a code for this action.
export const sendCustomerCode = async (action, d, summary) => {
  const user = await User.findOne({ username: d.username }).select("email");
  await issueOtp(purposeOf(action), actionKey(action, d), user.email, { summary });
};

// Checks the code the customer read out. Uses it up. Throws 401 when wrong.
export const requireCustomerCode = async (action, d, otp) => {
  const ok = await verifyOtp(purposeOf(action), actionKey(action, d), otp);
  if (!ok) {
    throw new HttpError(
      401,
      "The code is wrong or has expired. Ask the customer for the code we emailed them, or send a new one."
    );
  }
};

// a***@gmail.com: shows staff where the code went without exposing the address.
export const maskEmail = (email = "") => {
  const [name, domain] = String(email).split("@");
  if (!domain) return "their registered email";
  return `${name[0] ?? ""}${"*".repeat(Math.max(name.length - 1, 2))}@${domain}`;
};
