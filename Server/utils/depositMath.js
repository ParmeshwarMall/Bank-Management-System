// Interest maths for fixed and recurring deposits. Pure functions: no database.
// Money is whole paise, rates are percent a year, and results are rounded to paise.

const DAY = 24 * 60 * 60 * 1000;

// Adds calendar months, staying inside the month (31 Jan + 1 month = 28 Feb).
export const addMonths = (date, months) => {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
};

const days = (from, to) => Math.max(0, (new Date(to) - new Date(from)) / DAY);

// Banks in India compound deposits every quarter.
const quarterly = (amount, ratePct, years) =>
  amount * Math.pow(1 + ratePct / 100 / 4, 4 * years);

// Fixed deposit paid out at the end of its term.
export const fdMaturity = (principal, ratePct, months) =>
  Math.round(quarterly(principal, ratePct, months / 12));

// Recurring deposit: every installment earns interest from the day it was paid
// until maturity. `installments` is [{ paidAt, amount }].
export const rdPayout = (installments, ratePct, maturityDate) =>
  Math.round(
    installments.reduce(
      (sum, i) => sum + quarterly(i.amount, ratePct, days(i.paidAt, maturityDate) / 365),
      0
    )
  );

// What an RD pays if every installment is paid on its due date (shown when opening).
export const rdProjected = (installment, ratePct, months, openedAt = new Date()) => {
  const installments = Array.from({ length: months }, (_, k) => ({
    paidAt: addMonths(openedAt, k),
    amount: installment,
  }));
  return rdPayout(installments, ratePct, addMonths(openedAt, months));
};

// Closing early earns only the plain savings rate on the days each rupee was held.
export const earlyFd = (principal, savingsPct, openedAt, now = new Date()) =>
  principal + Math.round((principal * savingsPct) / 100 * (days(openedAt, now) / 365));

export const earlyRd = (installments, savingsPct, now = new Date()) =>
  installments.reduce(
    (sum, i) => sum + i.amount + Math.round((i.amount * savingsPct) / 100 * (days(i.paidAt, now) / 365)),
    0
  );

// Interest for one month on the balance at the end of each day. `dayBalances` is
// an array with one paise balance per day of the month.
export const monthInterest = (dayBalances, savingsPct) =>
  Math.round(dayBalances.reduce((sum, b) => sum + (b * savingsPct) / 100 / 365, 0));
