import mongoose from "mongoose";
import Deposit from "../models/deposits.js";
import User from "../models/users.js";
import { HttpError } from "../utils/http.js";
import { requireAmount, toRupees } from "../utils/money.js";
import { getRates, setRates } from "../utils/rates.js";
import { previewInterest, postInterest } from "../utils/interest.js";
import { fdMaturity, rdProjected } from "../utils/depositMath.js";
import {
  TENURES, FD_MIN, FD_MAX, RD_MIN, RD_MAX,
  requireTenure, requireBetween,
  openFd, openRd, payInstallment, closeEarly, settleDue, describeDeposit, listDeposits,
} from "../utils/deposits.js";

const limits = { tenures: TENURES, fdMin: FD_MIN / 100, fdMax: FD_MAX / 100, rdMin: RD_MIN / 100, rdMax: RD_MAX / 100 };

const requireId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Choose a deposit.");
  return id;
};

// ---------- customer ----------

// Listing first pays out anything that has reached its term, so the page is always current.
export const myDeposits = async (req, res) => {
  await settleDue({ username: req.user.username });
  res.json({ ...(await listDeposits(req.user.username)), limits });
};

// "What would it pay?" for the open-a-deposit forms. Changes nothing.
export const quoteDeposit = async (req, res) => {
  const rates = await getRates();
  const months = requireTenure(req.body.months);
  if (req.body.kind === "rd") {
    const paise = requireBetween(requireAmount(req.body.amount), RD_MIN, RD_MAX, "A monthly installment");
    const maturity = rdProjected(paise, rates.rd, months);
    return res.json({ rate: rates.rd, maturity: toRupees(maturity), interest: toRupees(maturity - paise * months), invested: toRupees(paise * months) });
  }
  const paise = requireBetween(requireAmount(req.body.amount), FD_MIN, FD_MAX, "A fixed deposit");
  const maturity = fdMaturity(paise, rates.fd, months);
  res.json({ rate: rates.fd, maturity: toRupees(maturity), interest: toRupees(maturity - paise), invested: toRupees(paise) });
};

export const openFixedDeposit = async (req, res) => {
  const paise = requireBetween(requireAmount(req.body.amount), FD_MIN, FD_MAX, "A fixed deposit");
  const dep = await openFd(req.user.username, paise, requireTenure(req.body.months));
  const rates = await getRates();
  res.status(201).json({
    message: `Fixed deposit ${dep.ref} opened at ${dep.rate}% for ${dep.months} months.`,
    deposit: describeDeposit(dep, rates),
  });
};

export const openRecurringDeposit = async (req, res) => {
  const paise = requireBetween(requireAmount(req.body.installment), RD_MIN, RD_MAX, "A monthly installment");
  const dep = await openRd(req.user.username, paise, requireTenure(req.body.months));
  const rates = await getRates();
  res.status(201).json({
    message: `Recurring deposit ${dep.ref} opened at ${dep.rate}%. The first installment was paid.`,
    deposit: describeDeposit(dep, rates),
  });
};

export const payRecurringInstallment = async (req, res) => {
  await payInstallment(req.user.username, requireId(req.body.id));
  res.json({ message: "Installment paid." });
};

export const closeDeposit = async (req, res) => {
  const payout = await closeEarly(req.user.username, requireId(req.body.id));
  res.json({ message: `Deposit closed early. Rs. ${toRupees(payout)} was added to your account.`, payout: toRupees(payout) });
};

// ---------- admin ----------

export const adminRates = async (req, res) => {
  res.json({ rates: await getRates() });
};

export const saveRates = async (req, res) => {
  const rates = await setRates(req.body);
  res.json({ message: "Rates saved. They apply to deposits opened from now on.", rates });
};

export const interestPreview = async (req, res) => {
  res.json(await previewInterest(req.body.month));
};

export const interestPost = async (req, res) => {
  const done = await postInterest(req.body.month);
  res.json({
    message: `Interest posted to ${done.accounts} account${done.accounts === 1 ? "" : "s"}: Rs. ${done.total} in total.`,
    ...done,
  });
};

export const settleAllDue = async (req, res) => {
  const count = await settleDue();
  res.json({ message: count ? `${count} deposit${count === 1 ? "" : "s"} paid out.` : "No deposit has reached its term.", count });
};

export const allDeposits = async (req, res) => {
  const rates = await getRates();
  const deps = await Deposit.find().sort({ createdAt: -1 }).limit(200);
  const names = new Map((await User.find({ username: { $in: deps.map((d) => d.username) } }).select("username name")).map((u) => [u.username, u.name]));
  res.json({
    rates,
    deposits: deps.map((d) => ({ ...describeDeposit(d, rates), username: d.username, name: names.get(d.username) ?? "" })),
  });
};
