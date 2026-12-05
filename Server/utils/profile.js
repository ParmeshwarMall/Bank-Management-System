import User from "../models/users.js";
import Transaction from "../models/transactions.js";

const isText = (v) => typeof v === "string" && v.length > 0;

// Shared by the customer ("my details") and admin ("edit a customer") flows.
// Returns "ok", "invalid" (no such user) or "exists" (new username taken),
// plus the final username so the caller can refresh a login token.
export const updateProfile = async (current, { nusername, email, contact, add }) => {
  const user = await User.findOne({ username: current });
  if (!user) return { status: "invalid" };

  const rename = isText(nusername) && nusername !== current;
  if (rename && (await User.exists({ username: nusername }))) {
    return { status: "exists" };
  }

  if (rename) user.username = nusername;
  if (isText(email)) user.email = email;
  if (contact) user.contact = contact;
  if (isText(add)) user.add = add;
  await user.save();

  if (rename) {
    await Transaction.updateMany({ username: current }, { username: nusername });
  }
  return { status: "ok", renamed: rename, username: user.username };
};
