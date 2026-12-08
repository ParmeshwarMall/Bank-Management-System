import { HttpError } from "./http.js";

// Input checks that throw a 400 the client can show. They return the cleaned value.

export const isText = (v) => typeof v === "string" && v.trim().length > 0;

export const requireText = (value, label, max = 200) => {
  if (!isText(value)) throw new HttpError(400, `Enter ${label}.`);
  const v = value.trim();
  if (v.length > max) throw new HttpError(400, `${label} is too long.`);
  return v;
};

export const requireEmail = (value) => {
  const v = requireText(value, "an email address", 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  return v;
};

export const requirePhone = (value) => {
  const v = String(value ?? "").trim();
  if (!/^\d{10}$/.test(v)) {
    throw new HttpError(400, "Mobile number must be 10 digits.");
  }
  return v;
};

export const requireAadhaar = (value) => {
  const v = String(value ?? "").trim();
  if (!/^\d{12}$/.test(v)) {
    throw new HttpError(400, "Aadhaar number must be 12 digits.");
  }
  return v;
};

export const requirePassword = (value) => {
  if (typeof value !== "string" || value.length < 6) {
    throw new HttpError(400, "Password must be at least 6 characters.");
  }
  if (value.length > 100) throw new HttpError(400, "Password is too long.");
  return value;
};

export const requireOneOf = (value, list, label) => {
  if (!list.includes(value)) throw new HttpError(400, `Choose ${label}.`);
  return value;
};
