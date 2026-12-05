import crypto from "crypto";
import Otp from "../models/otp.js";
import otp_email_template from "../controllers/otpSendTemplate.js";
import { sendMail } from "./mail.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashOtp = (purpose, key, otp) =>
  crypto
    .createHmac("sha256", process.env.SECRET_KEY)
    .update(`${purpose}:${key}:${otp}`)
    .digest("hex");

// Creates an OTP, stores only its hash on the server and emails it.
// The OTP itself is never returned to the caller.
export const issueOtp = async (purpose, key, email) => {
  const otp = String(crypto.randomInt(100000, 1000000));
  await Otp.findOneAndUpdate(
    { purpose, key },
    {
      hash: hashOtp(purpose, key, otp),
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
    { upsert: true }
  );
  await sendMail({
    to: email,
    subject: "Verification",
    html: otp_email_template.replace("{OTP_CODE}", otp),
  });
};

// Checks an OTP. With consume=true a correct OTP can't be used again.
export const verifyOtp = async (purpose, key, otp, { consume = true } = {}) => {
  if (typeof otp !== "string" && typeof otp !== "number") return false;
  const doc = await Otp.findOne({ purpose, key });
  if (!doc || doc.expiresAt < new Date()) return false;

  if (doc.attempts >= MAX_ATTEMPTS) {
    await doc.deleteOne();
    return false;
  }

  const given = Buffer.from(hashOtp(purpose, key, String(otp).trim()));
  const stored = Buffer.from(doc.hash);
  if (given.length === stored.length && crypto.timingSafeEqual(given, stored)) {
    if (consume) await doc.deleteOne();
    return true;
  }

  doc.attempts += 1;
  await doc.save();
  return false;
};
