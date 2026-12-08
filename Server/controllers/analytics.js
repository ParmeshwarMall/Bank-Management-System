import { customerSeries, bankFlow, weeklySignups, topBalances } from "../utils/analytics.js";

export const myAnalytics = async (req, res) => {
  res.json({ days: await customerSeries(req.user.username, 30) });
};

export const adminAnalytics = async (req, res) => {
  const [flow, signups, top] = await Promise.all([bankFlow(30), weeklySignups(12), topBalances(5)]);
  res.json({ flow, signups, top });
};
