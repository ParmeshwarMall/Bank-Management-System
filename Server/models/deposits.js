import mongoose from "mongoose";

// A fixed deposit (FD) or recurring deposit (RD) held by a customer.
// Money amounts are whole paise. The rate is locked on the day it is opened.
const depositSchema = new mongoose.Schema(
  {
    ref: String, // shown to the customer, like FD-7K2M9Q
    username: { type: String, index: true },
    kind: { type: String, enum: ["FD", "RD"] },
    amount: Number, // FD: the amount put in. RD: the monthly installment
    months: Number,
    rate: Number, // percent a year
    openedAt: Date,
    maturityDate: Date,
    installments: [{ _id: false, no: Number, paidAt: Date, amount: Number }], // RD (an FD has just the first)
    status: { type: String, enum: ["active", "matured", "closed"], default: "active" },
    settledAt: Date,
    payout: Number, // what was paid back into the account
  },
  { timestamps: true }
);

depositSchema.index({ status: 1, maturityDate: 1 });

export default mongoose.model("deposits", depositSchema);
