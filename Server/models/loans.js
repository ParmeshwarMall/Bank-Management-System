import mongoose from "mongoose";

// A loan application and, once approved, the running loan.
// Amounts are whole paise. The month-by-month schedule is not stored: it is worked out
// from principal, rate and months, so it can never disagree with them.
const loanSchema = new mongoose.Schema(
  {
    ref: String, // LN-7K2M9Q
    username: { type: String, index: true },
    type: { type: String, enum: ["housing", "vehicle", "education", "senior", "msme"] },
    principal: Number,
    rate: Number, // percent a year, locked when the loan is approved
    months: Number,
    emi: Number,
    purpose: { type: String, maxlength: 200 },
    status: { type: String, enum: ["pending", "rejected", "active", "closed"], default: "pending" },
    reason: String, // why it was rejected
    decidedAt: Date,
    disbursedAt: Date,
    payments: [{ _id: false, no: Number, paidAt: Date, amount: Number, interest: Number, principal: Number }],
    closedAt: Date,
    closedHow: { type: String, enum: ["repaid", "prepaid"] },
  },
  { timestamps: true }
);

loanSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("loans", loanSchema);
