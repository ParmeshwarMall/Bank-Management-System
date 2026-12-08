import mongoose from "mongoose";
import Loan from "../models/loans.js";
import User from "../models/users.js";
import { HttpError } from "../utils/http.js";
import { requireAmount, toRupees } from "../utils/money.js";
import { sendMail } from "../utils/mail.js";
import { requireText } from "../utils/validate.js";
import { addMonths } from "../utils/depositMath.js";
import { totals } from "../utils/loanMath.js";
import { productList } from "../utils/loanProducts.js";
import {
  requireLoanTerms, applyForLoan, describeLoan, scheduleWithStatus, payEmi, prepay, approveLoan, rejectLoan,
} from "../utils/loans.js";
import { loanApprovedEmail, loanRejectedEmail } from "../utils/emails.js";

const requireId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Choose a loan.");
  return id;
};

// A failed email must never undo a decision that was already saved.
const tryMail = async (message) => {
  try {
    await sendMail(message);
  } catch (err) {
    console.error("Loan email failed:", err);
  }
};

// ---------- customer ----------

export const myLoans = async (req, res) => {
  const loans = await Loan.find({ username: req.user.username }).sort({ createdAt: -1 });
  res.json({ products: productList(), loans: loans.map((l) => describeLoan(l)) });
};

// "What would the EMI be?" while filling in the form. Changes nothing.
export const quoteLoan = async (req, res) => {
  const paise = requireAmount(req.body.amount);
  const { product, months } = requireLoanTerms({ type: req.body.type, paise, months: req.body.months });
  const t = totals(paise, product.rate, months);
  res.json({ rate: product.rate, emi: toRupees(t.emi), interest: toRupees(t.interest), payable: toRupees(t.payable) });
};

export const applyLoan = async (req, res) => {
  const paise = requireAmount(req.body.amount);
  const loan = await applyForLoan(req.user.username, {
    type: req.body.type, paise, months: req.body.months, purpose: req.body.purpose,
  });
  res.status(201).json({
    message: `Application ${loan.ref} received. A bank employee will review it and email you.`,
    loan: describeLoan(loan),
  });
};

export const loanSchedule = async (req, res) => {
  const loan = await Loan.findOne({ _id: requireId(req.body.id), username: req.user.username });
  if (!loan) throw new HttpError(404, "Loan not found.");
  if (loan.status === "pending" || loan.status === "rejected") {
    throw new HttpError(409, "The schedule is available once a loan is approved.");
  }
  res.json({ schedule: scheduleWithStatus(loan) });
};

export const payLoanEmi = async (req, res) => {
  const done = await payEmi(req.user.username, requireId(req.body.id));
  res.json({
    message: done.closed ? "Last EMI paid. The loan is fully repaid." : `EMI of Rs. ${toRupees(done.amount)} paid.`,
  });
};

export const prepayLoan = async (req, res) => {
  const owed = await prepay(req.user.username, requireId(req.body.id));
  res.json({ message: `Loan paid off with Rs. ${toRupees(owed)}. It is now closed.` });
};

// ---------- admin ----------

export const adminLoans = async (req, res) => {
  const [pending, active, closed] = await Promise.all([
    Loan.find({ status: "pending" }).sort({ createdAt: 1 }),
    Loan.find({ status: "active" }).sort({ disbursedAt: -1 }).limit(200),
    Loan.find({ status: { $in: ["closed", "rejected"] } }).sort({ updatedAt: -1 }).limit(30),
  ]);
  const all = [...pending, ...active, ...closed];
  const users = await User.find({ username: { $in: all.map((l) => l.username) } }).select("username name amount accountNo");
  const by = new Map(users.map((u) => [u.username, u]));
  const show = (l) => {
    const u = by.get(l.username);
    return { ...describeLoan(l), username: l.username, name: u?.name ?? "", accountNo: u?.accountNo ?? "", balance: u ? toRupees(u.amount) : null };
  };
  res.json({ pending: pending.map(show), active: active.map(show), closed: closed.map(show) });
};

export const approveLoanApplication = async (req, res) => {
  const loan = await approveLoan(requireId(req.body.id));
  const user = await User.findOne({ username: loan.username }).select("name email");
  const d = describeLoan(loan);
  await tryMail({
    to: user.email,
    ...loanApprovedEmail({
      name: user.name, ref: loan.ref, typeLabel: d.typeLabel, principal: d.principal, emi: d.emi, months: loan.months, rate: loan.rate,
      firstDue: addMonths(loan.disbursedAt, 1).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
    }),
  });
  res.json({ message: `Approved. Rs. ${d.principal} was paid into ${loan.username}'s account.` });
};

export const rejectLoanApplication = async (req, res) => {
  const reason = requireText(req.body.reason, "a reason", 200);
  const loan = await rejectLoan(requireId(req.body.id), reason);
  const user = await User.findOne({ username: loan.username }).select("name email");
  await tryMail({
    to: user.email,
    ...loanRejectedEmail({ name: user.name, ref: loan.ref, typeLabel: describeLoan(loan).typeLabel, reason }),
  });
  res.json({ message: `Rejected. ${user.name} has been told the reason.` });
};
