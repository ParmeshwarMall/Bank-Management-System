import rateLimit from "express-rate-limit";

const limiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ message }),
  });

// login, OTP check and password reset attempts
export const authLimiter = limiter(
  15,
  Number(process.env.AUTH_RATE_LIMIT) || 20,
  "Too many attempts. Please try again later."
);

// looking up who owns an account number or username (stops guessing)
export const lookupLimiter = limiter(
  10,
  30,
  "Too many lookups. Please try again later."
);

// codes staff ask for at the counter (more generous: one admin serves many customers)
export const staffOtpLimiter = limiter(
  10,
  30,
  "Too many codes requested. Please try again in a few minutes."
);

// anything that sends an email
export const otpLimiter = limiter(
  10,
  5,
  "Too many OTP requests. Please try again later."
);
