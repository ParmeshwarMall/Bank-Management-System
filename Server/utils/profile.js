import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import { HttpError } from "./http.js";
import { isText, requireEmail, requirePhone, requireText } from "./validate.js";
import { runAtomic } from "./db.js";

// Shared by the customer ("my details") and admin ("edit a customer") flows.
// Every field is optional; only the ones given are changed. Throws an
// HttpError (400 bad value, 404 no such customer, 409 username taken).
// Returns { renamed, username } so the caller can refresh a login token.
export const updateProfile = async (current, { nusername, email, contact, add }) => {
  const user = await User.findOne({ username: current });
  if (!user) throw new HttpError(404, "Account not found.");

  const rename = isText(nusername) && nusername.trim() !== current;
  if (rename) {
    const username = requireText(nusername, "a username", 40);
    if (await User.exists({ username })) {
      throw new HttpError(409, "That username is already taken.");
    }
    user.username = username;
  }

  const oldEmail = user.email;
  if (isText(email)) user.email = requireEmail(email);
  if (contact) user.contact = requirePhone(contact);
  if (isText(add)) user.add = requireText(add, "an address", 200);

  // the username on statement rows must follow a rename, in the same step
  await runAtomic(async (session) => {
    await user.save({ session });
    if (rename) {
      await Transaction.updateMany({ username: current }, { username: user.username }, { session });
      await Transaction.updateMany({ counterparty: current }, { counterparty: user.username }, { session });
    }
  });

  return {
    renamed: rename,
    username: user.username,
    // so the OLD address can be warned
    emailChanged: oldEmail && oldEmail !== user.email ? { from: oldEmail, to: user.email } : null,
    user,
  };
};
