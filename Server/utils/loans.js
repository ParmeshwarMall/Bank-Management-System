import crypto from "crypto";
import Loan from "../models/loans.js";
import User from "../models/users.js";
import { runAtomic } from "./db.js";
import { HttpError } from "./http.js";
import { postToAccount } from "./money.js";
import { alertTransaction } from "./alerts.js";
import { addMonths } from "./depositMath.js";
import { emi, schedule } from "./loanMath.js";
import { loanProducts, MIN_MONTHS, MAX_ACTIVE_LOANS } from "./loanProducts.js";

const newRef = () => `LN-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
const rupees = (p) => p / 100;

// Checks type, amount (paise) and months against the product's limits.
export const requireLoanTerms = ({ type, paise, months }) => {
  const product = loanProducts[type];
  if (!product) throw new HttpError(400, "Choose a loan type.");
  const m = Number(months);
  if (!Number.isInteger(m) || m < MIN_MONTHS || m > product.maxMonths) {
    throw new HttpError(400, `A ${product.label.toLowerCase()} runs for ${MIN_MONTHS} to ${product.maxMonths} months.`);
  }
  if (paise < product.minAmount || paise > product.maxAmount) {
    throw new HttpError(400, `A ${product.label.toLowerCase()} is between Rs. ${product.minAmount / 100} and Rs. ${product.maxAmount / 100}.`);
  }
  return { product, months: m };
};

export const applyForLoan = async (username, { type, paise, months, purpose }) => {
  const { product, months: m } = requireLoanTerms({ type, paise, months });
  const why = String(purpose ?? "").trim();
  if (why.length < 3 || why.length > 200) {
    throw new HttpError(400, "Tell us what the loan is for (3 to 200 characters).");
  }
  const user = await User.findOne({ username }).select("status frozen");
  if (!user || user.status !== "active") throw new HttpError(403, "This account cannot apply for a loan.");
  if (user.frozen) throw new HttpError(403, "This account is frozen. Please contact the bank.");
  if (await Loan.exists({ username, status: "pending" })) {
    throw new HttpError(409, "You already have a loan application waiting for a decision.");
  }
  if ((await Loan.countDocuments({ username, status: "active" })) >= MAX_ACTIVE_LOANS) {
    throw new HttpError(409, `You can have at most ${MAX_ACTIVE_LOANS} running loans.`);
  }
  return Loan.create({
    ref: newRef(), username, type, principal: paise, rate: product.rate, months: m,
    emi: emi(paise, product.rate, m), purpose: why,
  });
};

// Rows of the schedule marked paid or not paid.
export const scheduleWithStatus = (loan) => {
  const rows = schedule(loan.principal, loan.rate, loan.months);
  return rows.map((row, i) => ({
    ...row,
    emi: rupees(row.emi),
    interest: rupees(row.interest),
    principal: rupees(row.principal),
    balance: rupees(row.balance),
    paid: i < loan.payments.length,
    paidAt: loan.payments[i]?.paidAt ?? null,
    dueDate: loan.disbursedAt ? addMonths(loan.disbursedAt, i + 1) : null,
  }));
};

const outstandingOf = (loan) => {
  if (loan.status !== "active") return 0;
  if (loan.payments.length === 0) return loan.principal;
  return schedule(loan.principal, loan.rate, loan.months)[loan.payments.length - 1].balance;
};

// The loan as the API shows it (money in rupees).
export const describeLoan = (loan, now = new Date()) => {
  const paid = loan.payments.length;
  const out = {
    id: String(loan._id),
    ref: loan.ref,
    type: loan.type,
    typeLabel: loanProducts[loan.type]?.label ?? loan.type,
    purpose: loan.purpose,
    principal: rupees(loan.principal),
    rate: loan.rate,
    months: loan.months,
    emi: rupees(loan.emi),
    status: loan.status,
    reason: loan.reason ?? null,
    appliedAt: loan.createdAt,
    decidedAt: loan.decidedAt ?? null,
    disbursedAt: loan.disbursedAt ?? null,
    paidCount: paid,
    outstanding: rupees(outstandingOf(loan)),
    nextDue: null,
  };
  if (loan.status === "active" && paid < loan.months) {
    const row = schedule(loan.principal, loan.rate, loan.months)[paid];
    const dueDate = addMonths(loan.disbursedAt, paid + 1);
    out.nextDue = { no: paid + 1, amount: rupees(row.emi), dueDate, overdue: dueDate < now };
  }
  return out;
};

const ownActive = async (username, id) => {
  const loan = await Loan.findOne({ _id: id, username });
  if (!loan) throw new HttpError(404, "Loan not found.");
  if (loan.status !== "active") throw new HttpError(409, "This loan is not running.");
  return loan;
};

// Pays the next EMI out of the customer's account.
export const payEmi = async (username, id) => {
  const loan = await ownActive(username, id);
  const paid = loan.payments.length;
  const row = schedule(loan.principal, loan.rate, loan.months)[paid];
  if (!row) throw new HttpError(409, "All EMIs are already paid.");

  const { user, txn } = await runAtomic(async (session) => {
    const posted = await postToAccount(session, { username, paise: row.emi, mode: "Debit", type: "Loan EMI", remarks: `${loan.ref} #${row.no}` });
    const last = row.no === loan.months;
    // only one request can add EMI number paid + 1
    const updated = await Loan.findOneAndUpdate(
      { _id: loan._id, status: "active", [`payments.${paid}`]: { $exists: false } },
      {
        $push: { payments: { no: row.no, paidAt: new Date(), amount: row.emi, interest: row.interest, principal: row.principal } },
        ...(last ? { $set: { status: "closed", closedAt: new Date(), closedHow: "repaid" } } : {}),
      },
      { new: true, session }
    );
    if (!updated) throw new HttpError(409, "That EMI was just paid.");
    return posted;
  });
  alertTransaction(user, txn);
  return { amount: row.emi, closed: row.no === loan.months };
};

// Pays off everything still owed (the principal not yet repaid) and closes the loan. No extra charge.
export const prepay = async (username, id) => {
  const loan = await ownActive(username, id);
  const paid = loan.payments.length;
  const owed = outstandingOf(loan);
  if (owed <= 0) throw new HttpError(409, "Nothing is left to pay.");

  const { user, txn } = await runAtomic(async (session) => {
    const posted = await postToAccount(session, { username, paise: owed, mode: "Debit", type: "Loan payoff", remarks: loan.ref });
    const updated = await Loan.findOneAndUpdate(
      { _id: loan._id, status: "active", payments: { $size: paid } },
      { $set: { status: "closed", closedAt: new Date(), closedHow: "prepaid" } },
      { new: true, session }
    );
    if (!updated) throw new HttpError(409, "The loan changed while you were paying. Please try again.");
    return posted;
  });
  alertTransaction(user, txn);
  return owed;
};

// ---------- admin ----------

const findPending = async (id) => {
  const loan = await Loan.findById(id);
  if (!loan) throw new HttpError(404, "That application no longer exists.");
  if (loan.status !== "pending") throw new HttpError(409, `That application was already ${loan.status}.`);
  return loan;
};

// Approving pays the loan amount into the customer's account.
export const approveLoan = async (id) => {
  const loan = await findPending(id);
  const { user, txn } = await runAtomic(async (session) => {
    const now = new Date();
    const updated = await Loan.findOneAndUpdate(
      { _id: loan._id, status: "pending" },
      { $set: { status: "active", decidedAt: now, disbursedAt: now } },
      { new: true, session }
    );
    if (!updated) throw new HttpError(409, "That application was just decided.");
    return postToAccount(session, { username: loan.username, paise: loan.principal, mode: "Credit", type: "Loan disbursed", remarks: loan.ref });
  });
  alertTransaction(user, txn);
  return Loan.findById(id);
};

export const rejectLoan = async (id, reason) => {
  const loan = await findPending(id);
  loan.status = "rejected";
  loan.reason = reason;
  loan.decidedAt = new Date();
  await loan.save();
  return loan;
};
