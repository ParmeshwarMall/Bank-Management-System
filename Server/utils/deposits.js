import crypto from "crypto";
import Deposit from "../models/deposits.js";
import { runAtomic } from "./db.js";
import { HttpError } from "./http.js";
import { postToAccount } from "./money.js";
import { alertTransaction } from "./alerts.js";
import { getRates } from "./rates.js";
import { addMonths, fdMaturity, rdPayout, rdProjected, earlyFd, earlyRd } from "./depositMath.js";

export const TENURES = [6, 12, 24, 36, 60]; // months
export const FD_MIN = 100000; // Rs. 1,000 in paise
export const FD_MAX = 1000000000; // Rs. 1 crore
export const RD_MIN = 50000; // Rs. 500 a month
export const RD_MAX = 100000000; // Rs. 10 lakh a month

const newRef = (kind) => `${kind}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

export const requireTenure = (months) => {
  const m = Number(months);
  if (!TENURES.includes(m)) throw new HttpError(400, `Choose a term of ${TENURES.join(", ")} months.`);
  return m;
};

export const requireBetween = (paise, min, max, label) => {
  if (paise < min || paise > max) {
    throw new HttpError(400, `${label} must be between Rs. ${min / 100} and Rs. ${max / 100}.`);
  }
  return paise;
};

// Opens a fixed deposit from the customer's balance. The rate is locked today.
export const openFd = async (username, paise, months) => {
  const rates = await getRates();
  const now = new Date();
  const ref = newRef("FD");
  const { user, txn, deposit } = await runAtomic(async (session) => {
    const posted = await postToAccount(session, { username, paise, mode: "Debit", type: "FD opened", remarks: ref });
    const [deposit] = await Deposit.create(
      [{ ref, username, kind: "FD", amount: paise, months, rate: rates.fd, openedAt: now, maturityDate: addMonths(now, months), installments: [{ no: 1, paidAt: now, amount: paise }] }],
      { session }
    );
    return { ...posted, deposit };
  });
  alertTransaction(user, txn);
  return deposit;
};

// Opens a recurring deposit and pays the first installment.
export const openRd = async (username, paise, months) => {
  const rates = await getRates();
  const now = new Date();
  const ref = newRef("RD");
  const { user, txn, deposit } = await runAtomic(async (session) => {
    const posted = await postToAccount(session, { username, paise, mode: "Debit", type: "RD installment", remarks: `${ref} #1` });
    const [deposit] = await Deposit.create(
      [{ ref, username, kind: "RD", amount: paise, months, rate: rates.rd, openedAt: now, maturityDate: addMonths(now, months), installments: [{ no: 1, paidAt: now, amount: paise }] }],
      { session }
    );
    return { ...posted, deposit };
  });
  alertTransaction(user, txn);
  return deposit;
};

// The next RD installment, once its due date has come.
export const payInstallment = async (username, id) => {
  const dep = await Deposit.findOne({ _id: id, username, kind: "RD" });
  if (!dep) throw new HttpError(404, "Recurring deposit not found.");
  if (dep.status !== "active") throw new HttpError(409, "This deposit is already closed.");
  const paid = dep.installments.length;
  if (paid >= dep.months) throw new HttpError(409, "All installments are already paid.");
  const due = addMonths(dep.openedAt, paid);
  if (due > new Date()) {
    throw new HttpError(409, `The next installment is due on ${due.toISOString().slice(0, 10)}.`);
  }

  const { user, txn } = await runAtomic(async (session) => {
    const posted = await postToAccount(session, { username, paise: dep.amount, mode: "Debit", type: "RD installment", remarks: `${dep.ref} #${paid + 1}` });
    // only one request can add installment number paid + 1
    const updated = await Deposit.findOneAndUpdate(
      { _id: dep._id, status: "active", [`installments.${paid}`]: { $exists: false } },
      { $push: { installments: { no: paid + 1, paidAt: new Date(), amount: dep.amount } } },
      { new: true, session }
    );
    if (!updated) throw new HttpError(409, "That installment was just paid.");
    return posted;
  });
  alertTransaction(user, txn);
};

// Pays a deposit back into the account. `payout` and `type` decide how and why.
const settle = async (dep, payout, type, status) => {
  const result = await runAtomic(async (session) => {
    const updated = await Deposit.findOneAndUpdate(
      { _id: dep._id, status: "active" },
      { $set: { status, settledAt: new Date(), payout } },
      { new: true, session }
    );
    if (!updated) return null; // someone else already settled it: never pay twice
    return postToAccount(session, { username: dep.username, paise: payout, mode: "Credit", type, remarks: dep.ref });
  });
  if (result) alertTransaction(result.user, result.txn);
  return result;
};

const maturityPayout = (dep) =>
  dep.kind === "FD" ? fdMaturity(dep.amount, dep.rate, dep.months) : rdPayout(dep.installments, dep.rate, dep.maturityDate);

// Pays out every deposit whose term has ended (for one customer, or for everyone).
export const settleDue = async ({ username } = {}) => {
  const filter = { status: "active", maturityDate: { $lte: new Date() }, ...(username ? { username } : {}) };
  let count = 0;
  for (const dep of await Deposit.find(filter).limit(500)) {
    try {
      if (await settle(dep, maturityPayout(dep), dep.kind === "FD" ? "FD matured" : "RD matured", "matured")) count++;
    } catch (err) {
      console.error(`Could not settle ${dep.ref}:`, err.message);
    }
  }
  return count;
};

// What the customer would get right now by closing early.
const earlyPayout = (dep, savings, now = new Date()) =>
  dep.kind === "FD" ? earlyFd(dep.amount, savings, dep.openedAt, now) : earlyRd(dep.installments, savings, now);

export const closeEarly = async (username, id) => {
  const dep = await Deposit.findOne({ _id: id, username });
  if (!dep) throw new HttpError(404, "Deposit not found.");
  if (dep.status !== "active") throw new HttpError(409, "This deposit is already closed.");
  if (dep.maturityDate <= new Date()) {
    throw new HttpError(409, "This deposit has reached its term and is paid out in full. Refresh the page.");
  }
  const { savings } = await getRates();
  const payout = earlyPayout(dep, savings);
  const result = await settle(dep, payout, dep.kind === "FD" ? "FD closed early" : "RD closed early", "closed");
  if (!result) throw new HttpError(409, "This deposit was just closed.");
  return payout;
};

const rupees = (p) => p / 100;

// The deposit as the API shows it: money in rupees, with the numbers the customer needs.
export const describeDeposit = (dep, rates, now = new Date()) => {
  const out = {
    id: String(dep._id),
    ref: dep.ref,
    kind: dep.kind,
    months: dep.months,
    rate: dep.rate,
    status: dep.status,
    openedAt: dep.openedAt,
    maturityDate: dep.maturityDate,
    settledAt: dep.settledAt,
    payout: dep.payout == null ? null : rupees(dep.payout),
  };
  if (dep.kind === "FD") {
    out.amount = rupees(dep.amount);
    out.maturityAmount = rupees(fdMaturity(dep.amount, dep.rate, dep.months));
  } else {
    const paid = dep.installments.length;
    out.installment = rupees(dep.amount);
    out.paidCount = paid;
    out.totalPaid = rupees(dep.amount * paid);
    out.projectedMaturity = rupees(rdProjected(dep.amount, dep.rate, dep.months, dep.openedAt));
    out.nextInstallment =
      dep.status === "active" && paid < dep.months
        ? { no: paid + 1, dueDate: addMonths(dep.openedAt, paid), due: addMonths(dep.openedAt, paid) <= now }
        : null;
  }
  if (dep.status === "active") out.earlyPayout = rupees(earlyPayout(dep, rates.savings, now));
  return out;
};

export const listDeposits = async (username) => {
  const rates = await getRates();
  const deps = await Deposit.find({ username }).sort({ createdAt: -1 });
  return { rates, deposits: deps.map((d) => describeDeposit(d, rates)) };
};
