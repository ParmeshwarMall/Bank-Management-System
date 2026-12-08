import mongoose from "mongoose";

const intPaise = {
  type: Number,
  validate: { validator: Number.isInteger, message: "must be whole paise" },
};

// One line of a customer's statement. Amounts are paise; the API shows rupees.
const transactionSchema = new mongoose.Schema(
  {
    txnId: String,
    username: String,
    amount: { ...intPaise, default: 0 },
    mode: { type: String, enum: ["Credit", "Debit"] },
    type: {
      type: String,
      enum: [
        "Opening deposit",
        "Deposit",
        "Withdrawal",
        "Transfer",
        "Interest",
        "FD opened",
        "FD matured",
        "FD closed early",
        "RD installment",
        "RD matured",
        "RD closed early",
        "Loan disbursed",
        "Loan EMI",
        "Loan payoff",
      ],
    },
    period: String, // "2026-11" on an Interest line: one interest credit per account per month
    counterparty: String, // the other account's username, for transfers
    remarks: { type: String, maxlength: 100 },
    balanceAfter: intPaise, // balance right after this transaction (null on very old rows)
    transdate: String, // YYYY-MM-DD (India time)
    transtime: String, // HH:MM:SS (India time)
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

transactionSchema.index({ txnId: 1 }, { unique: true, sparse: true });
transactionSchema.index({ username: 1, createdAt: -1 });
// Interest can be posted only once per account per month, even if the button is pressed twice.
transactionSchema.index(
  { username: 1, period: 1 },
  { unique: true, partialFilterExpression: { period: { $type: "string" } } }
);

transactionSchema.set("autoIndex", false);

transactionSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.amount = ret.amount / 100;
    if (ret.balanceAfter != null) ret.balanceAfter = ret.balanceAfter / 100;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("transactions", transactionSchema);
