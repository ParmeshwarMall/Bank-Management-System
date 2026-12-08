import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import { runAtomic } from "./db.js";
import { HttpError } from "./http.js";
import { postToAccount } from "./money.js";
import { alertTransaction } from "./alerts.js";
import { getRates } from "./rates.js";
import { interestTypes } from "./accountTypes.js";
import { monthInterest } from "./depositMath.js";

const istMonthNow = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7); // YYYY-MM

// Interest is only posted for a month that is over.
export const requireCompletedMonth = (month) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month))) {
    throw new HttpError(400, "Choose a month like 2026-11.");
  }
  if (month >= istMonthNow()) {
    throw new HttpError(400, "Interest can only be posted for a month that has ended.");
  }
  return month;
};

const daysOf = (month) => {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
};

// The balance at the end of each day of the month, worked out from the statement.
const dayBalances = async (username, days) => {
  const lines = await Transaction.find({ username, transdate: { $lte: days[days.length - 1] } })
    .sort({ createdAt: 1 })
    .select("transdate balanceAfter")
    .lean();
  let i = 0;
  let balance = 0;
  return days.map((day) => {
    while (i < lines.length && lines[i].transdate <= day) {
      balance = lines[i].balanceAfter ?? balance;
      i++;
    }
    return balance;
  });
};

const eligible = () => User.find({ status: "active", acctype: { $in: interestTypes } });

// What each account would earn for the month (nothing is written).
export const previewInterest = async (month) => {
  requireCompletedMonth(month);
  const { savings } = await getRates();
  const days = daysOf(month);
  const posted = new Set(await Transaction.find({ type: "Interest", period: month }).distinct("username"));

  const accounts = [];
  for (const user of await eligible()) {
    const interest = monthInterest(await dayBalances(user.username, days), savings);
    if (interest > 0) {
      accounts.push({ username: user.username, name: user.name, interest: interest / 100, alreadyPosted: posted.has(user.username) });
    }
  }
  const total = accounts.filter((a) => !a.alreadyPosted).reduce((s, a) => s + Math.round(a.interest * 100), 0) / 100;
  return { month, rate: savings, accounts, total };
};

// Credits the interest. Safe to press twice: an account is never paid twice for a month.
export const postInterest = async (month) => {
  const preview = await previewInterest(month);
  const [y, m] = month.split("-").map(Number);
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

  let posted = 0;
  let total = 0;
  for (const a of preview.accounts.filter((x) => !x.alreadyPosted)) {
    const paise = Math.round(a.interest * 100);
    try {
      const { user, txn } = await runAtomic((session) =>
        postToAccount(session, { username: a.username, paise, mode: "Credit", type: "Interest", remarks: `Interest for ${label}`, period: month })
      );
      alertTransaction(user, txn);
      posted++;
      total += paise;
    } catch (err) {
      if (err.code !== 11000) console.error(`Interest failed for ${a.username}:`, err.message);
    }
  }
  return { month, rate: preview.rate, accounts: posted, total: total / 100 };
};
