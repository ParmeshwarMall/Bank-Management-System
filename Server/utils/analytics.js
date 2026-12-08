import User from "../models/users.js";
import Transaction from "../models/transactions.js";

const istDay = (date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD

// The last `count` days, oldest first, as IST date strings.
export const lastDays = (count, now = new Date()) =>
  Array.from({ length: count }, (_, i) => istDay(new Date(now.getTime() - (count - 1 - i) * 86400000)));

const rupees = (paise) => paise / 100;

// A customer's own money in and out per day, and the balance at the end of each day.
export const customerSeries = async (username, count = 30) => {
  const days = lastDays(count);
  const lines = await Transaction.find({ username, transdate: { $lte: days[count - 1] } })
    .sort({ createdAt: 1 })
    .select("transdate mode amount balanceAfter")
    .lean();
  let i = 0;
  let balance = 0;
  return days.map((day) => {
    let moneyIn = 0;
    let moneyOut = 0;
    while (i < lines.length && lines[i].transdate <= day) {
      const line = lines[i++];
      balance = line.balanceAfter ?? balance;
      if (line.transdate === day) {
        if (line.mode === "Credit") moneyIn += line.amount;
        else moneyOut += line.amount;
      }
    }
    return { day, in: rupees(moneyIn), out: rupees(moneyOut), balance: rupees(balance) };
  });
};

// Money that really enters or leaves the bank per day. Transfers are left out: they appear as a
// debit and a credit and would count twice.
export const bankFlow = async (count = 30) => {
  const days = lastDays(count);
  const sums = await Transaction.aggregate([
    { $match: { transdate: { $gte: days[0], $lte: days[count - 1] }, type: { $in: ["Opening deposit", "Deposit", "Withdrawal"] } } },
    { $group: { _id: { day: "$transdate", mode: "$mode" }, total: { $sum: "$amount" } } },
  ]);
  const at = new Map(sums.map((s) => [`${s._id.day}|${s._id.mode}`, s.total]));
  return days.map((day) => ({
    day,
    in: rupees(at.get(`${day}|Credit`) ?? 0),
    out: rupees(at.get(`${day}|Debit`) ?? 0),
  }));
};

// Accounts opened per week, for the last `weeks` weeks (weeks end today, oldest first).
export const weeklySignups = async (weeks = 12) => {
  const end = Date.now();
  const start = new Date(end - weeks * 7 * 86400000);
  const users = await User.find({ createdAt: { $gte: start } }).select("createdAt").lean();
  const counts = Array(weeks).fill(0);
  for (const u of users) {
    const idx = weeks - 1 - Math.floor((end - u.createdAt.getTime()) / (7 * 86400000));
    if (idx >= 0 && idx < weeks) counts[idx]++;
  }
  return counts.map((count, i) => ({
    weekEnding: istDay(new Date(end - (weeks - 1 - i) * 7 * 86400000)),
    count,
  }));
};

export const topBalances = async (limit = 5) => {
  const users = await User.find({ status: "active" }).sort({ amount: -1 }).limit(limit).select("name username amount");
  return users.map((u) => ({ name: u.name, username: u.username, balance: rupees(u.amount) }));
};
