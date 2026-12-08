import mongoose from "mongoose";
import { accountTypes, genders } from "../utils/accountTypes.js";

// Money is stored in paise (Rs. 10.50 = 1050) so adding and subtracting is exact.
// The API shows rupees: toJSON below converts `amount` back.
const userSchema = new mongoose.Schema(
  {
    accountNo: String,
    name: String,
    fname: String,
    dob: String,
    gender: { type: String, enum: genders },
    email: { type: String, lowercase: true, trim: true },
    contact: String,
    aadhaar: String,
    pan: { type: String, uppercase: true, trim: true },
    username: String,
    password: String,
    image: String,
    signature: String,
    acctype: { type: String, enum: accountTypes },
    amount: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "amount must be whole paise" },
    },
    add: String,
    status: { type: String, enum: ["active", "closed"], default: "active" },
    closedAt: Date,
    // Frozen: nothing can be sent or paid out, but money can still arrive.
    frozen: { type: Boolean, default: false },
    frozenAt: Date,
    frozenReason: String,
    // Repeated wrong passwords lock the login for a while.
    failedLogins: { type: Number, default: 0 },
    lockUntil: Date,
  },
  {
    timestamps: true,
    // Indexes are created by utils/indexes.js at startup, so one bad index
    // (for example old duplicate data) is reported instead of breaking the app.
    autoIndex: false,
  }
);

userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ accountNo: 1 }, { unique: true, sparse: true });
userSchema.index({ aadhaar: 1 }, { unique: true, sparse: true });
// PAN is optional: only index it when it is a non-empty string
userSchema.index(
  { pan: 1 },
  { unique: true, partialFilterExpression: { pan: { $type: "string", $gt: "" } } }
);

userSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.amount = ret.amount / 100;
    delete ret.__v;
    delete ret.failedLogins;
    return ret;
  },
});

export default mongoose.model("users", userSchema);
