import Setting from "../models/settings.js";
import { HttpError } from "./http.js";

const DEFAULTS = { savings: 3.5, fd: 6.5, rd: 6.0 };

// The interest rates (percent a year). The admin can change them.
export const getRates = async () => {
  const doc = await Setting.findById("rates").lean();
  return {
    savings: doc?.savings ?? DEFAULTS.savings,
    fd: doc?.fd ?? DEFAULTS.fd,
    rd: doc?.rd ?? DEFAULTS.rd,
  };
};

const rate = (value, label) => {
  const text = String(value ?? "").trim();
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(text) || Number(text) > 15) {
    throw new HttpError(400, `${label} must be between 0 and 15 with at most 2 decimals.`);
  }
  return Number(text);
};

export const setRates = async ({ savings, fd, rd }) => {
  const next = {
    savings: rate(savings, "The savings rate"),
    fd: rate(fd, "The FD rate"),
    rd: rate(rd, "The RD rate"),
  };
  await Setting.findByIdAndUpdate("rates", { ...next, updatedAt: new Date() }, { upsert: true });
  return next;
};
