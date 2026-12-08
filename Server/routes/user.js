import express from "express";
import multer from "multer";

import {
  login,
  loginOTP,
  transaction,
  emailTransaction,
  transfer,
  detail,
  updateDetails,
  verifyUser,
  verifyEmail,
  checkOtp,
  passwordChange,
  changePassword,
  logout,
  userAuth,
} from "../controllers/user.js";
import { register } from "../controllers/admin.js";
import { userMiddleware } from "../middlewares/auth.js";
import { authLimiter, otpLimiter } from "../middlewares/rateLimit.js";

const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.post("/login", authLimiter, login);
router.post("/loginOTP", authLimiter, otpLimiter, loginOTP);
router.get("/transaction", userMiddleware, transaction);
router.post("/emailTransaction", userMiddleware, otpLimiter, emailTransaction);
router.post("/transfer", userMiddleware, transfer);
router.get("/detail", userMiddleware, detail);
router.post("/updateDetails", userMiddleware, updateDetails);
router.post("/verifyUser", otpLimiter, verifyUser);
router.post("/verifyEmail", otpLimiter, verifyEmail);
router.post("/checkOtp", authLimiter, checkOtp);
router.post("/passwordChange", authLimiter, passwordChange);
router.post("/changePassword", userMiddleware, authLimiter, changePassword);
router.post(
  "/register",
  authLimiter,
  upload.fields([{ name: "image" }, { name: "signature" }]),
  register
);
router.post("/logout", logout);
router.get("/userAuth", userMiddleware, userAuth);

export default router;
