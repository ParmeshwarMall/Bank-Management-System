import mongoose from "mongoose";
import { accountTypes, genders } from "../utils/accountTypes.js";

// A sign-up waiting for a bank employee to approve it. It becomes a real
// customer (users collection) only when approved, so people who were never
// approved never show up in customer lists, balances or transfers.
const applicationSchema = new mongoose.Schema(
  {
    name: String,
    fname: String,
    dob: String,
    gender: { type: String, enum: genders },
    email: { type: String, lowercase: true, trim: true },
    contact: String,
    aadhaar: String,
    pan: { type: String, uppercase: true, trim: true },
    username: String,
    password: String, // already hashed
    image: String,
    signature: String,
    acctype: { type: String, enum: accountTypes },
    add: String,
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    reason: String, // why it was rejected
    reviewedAt: Date,
    accountNo: String, // set when approved
  },
  { timestamps: true, autoIndex: false }
);

// Only one PENDING application may use a username, Aadhaar or PAN at a time.
// Decided applications are history and do not block anything.
const pending = { status: "pending" };
applicationSchema.index({ username: 1 }, { unique: true, partialFilterExpression: pending });
applicationSchema.index({ aadhaar: 1 }, { unique: true, partialFilterExpression: pending });
applicationSchema.index(
  { pan: 1 },
  { unique: true, partialFilterExpression: { status: "pending", pan: { $type: "string", $gt: "" } } }
);
applicationSchema.index({ status: 1, createdAt: -1 });

applicationSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("applications", applicationSchema);
