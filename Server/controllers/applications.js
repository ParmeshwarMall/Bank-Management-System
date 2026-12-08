import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/users.js";
import Application from "../models/applications.js";
import { sendMail } from "../utils/mail.js";
import { verifyOtp } from "../utils/otp.js";
import { runAtomic } from "../utils/db.js";
import { insertCustomer } from "../utils/money.js";
import { HttpError } from "../utils/http.js";
import { uniqueAccountNo } from "../utils/accountNumber.js";
import { readAccountForm, assertNotInUse, uploadPhotos } from "../utils/accountForm.js";
import { requireText } from "../utils/validate.js";
import {
  applicationReceivedEmail,
  applicationApprovedEmail,
  applicationRejectedEmail,
} from "../utils/emails.js";

// A failed email must never undo a decision that was already saved.
const tryMail = async (message) => {
  try {
    await sendMail(message);
  } catch (err) {
    console.error("Application email failed:", err);
  }
};

// Public sign-up: saves an application that waits for approval. No customer
// account exists, and nobody can log in, until an employee approves it.
export const submitApplication = async (req, res) => {
  const { fields, password } = readAccountForm(req.body, req.files);
  await assertNotInUse(fields);

  if (!(await verifyOtp("register", fields.email, req.body.otp))) {
    throw new HttpError(400, "Email verification failed or OTP expired");
  }

  const hashed = await bcrypt.hash(password, 12);
  const photos = await uploadPhotos(req.files);
  await Application.create({ ...fields, password: hashed, ...photos });

  await tryMail({
    to: fields.email,
    ...applicationReceivedEmail({ name: fields.name, username: fields.username }),
  });

  res.status(201).json({
    message: "Application received. We will email you when it has been reviewed.",
  });
};

// Admin: what is waiting, and the last decisions.
export const listApplications = async (req, res) => {
  const pending = await Application.find({ status: "pending" }).sort({ createdAt: 1 });
  const decided = await Application.find({ status: { $ne: "pending" } })
    .sort({ reviewedAt: -1 })
    .limit(20);
  res.json({ pending, decided });
};

const findPending = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Choose an application.");
  const app = await Application.findById(id);
  if (!app) throw new HttpError(404, "That application no longer exists.");
  if (app.status !== "pending") {
    throw new HttpError(409, `That application was already ${app.status}.`);
  }
  return app;
};

// Approving creates the real customer account (with Rs. 0) and emails the applicant.
export const approveApplication = async (req, res) => {
  const app = await findPending(req.body.id);

  // an employee may have opened an account with the same details in the meantime
  for (const field of ["username", "aadhaar", "pan"]) {
    if (app[field] && (await User.exists({ [field]: app[field] }))) {
      throw new HttpError(409, `Cannot approve: a customer already uses this ${field}.`);
    }
  }

  const accountNo = await uniqueAccountNo((no) => User.exists({ accountNo: no }));
  await runAtomic(async (session) => {
    await insertCustomer(
      session,
      {
        accountNo,
        name: app.name,
        fname: app.fname,
        dob: app.dob,
        gender: app.gender,
        email: app.email,
        contact: app.contact,
        aadhaar: app.aadhaar,
        pan: app.pan,
        username: app.username,
        password: app.password,
        image: app.image,
        signature: app.signature,
        acctype: app.acctype,
        add: app.add,
      },
      0
    );
    app.status = "approved";
    app.reviewedAt = new Date();
    app.accountNo = accountNo;
    await app.save({ session });
  });

  await tryMail({
    to: app.email,
    ...applicationApprovedEmail({
      name: app.name,
      username: app.username,
      accountNo,
      acctype: app.acctype,
    }),
  });

  res.json({ message: `Approved. The account number is ${accountNo}.`, accountNo });
};

// Rejecting needs a reason: the applicant is told what it was.
export const rejectApplication = async (req, res) => {
  const reason = requireText(req.body.reason, "a reason", 200);
  const app = await findPending(req.body.id);

  app.status = "rejected";
  app.reason = reason;
  app.reviewedAt = new Date();
  await app.save();

  await tryMail({
    to: app.email,
    ...applicationRejectedEmail({ name: app.name, reason }),
  });

  res.json({ message: `Rejected. ${app.name} has been told the reason.` });
};
