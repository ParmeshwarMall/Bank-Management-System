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
  20,
  "Too many attempts. Please try again later."
);

// anything that sends an email
export const otpLimiter = limiter(
  10,
  5,
  "Too many OTP requests. Please try again later."
);
