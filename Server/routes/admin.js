import express from "express";
import multer from "multer";

import {
  login,
  form,
  balance,
  deposite,
  withdraw,
  transfer,
  deleteAccount,
  transaction,
  emailTransaction,
  userDetail,
  updateUserDetails,
  allUsers,
  allTransactions,
  logout,
  adminAuth,
} from "../controllers/admin.js";
import { verifyEmail } from "../controllers/user.js";
import { adminMiddleware } from "../middlewares/auth.js";
import { authLimiter, otpLimiter } from "../middlewares/rateLimit.js";

const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.post("/login", authLimiter, login);
router.post(
  "/form",
  adminMiddleware,
  upload.fields([{ name: "image" }, { name: "signature" }]),
  form
);
router.post("/verifyEmail", adminMiddleware, otpLimiter, verifyEmail);
router.post("/balance", adminMiddleware, balance);
router.post("/deposite", adminMiddleware, deposite);
router.post("/withdraw", adminMiddleware, withdraw);
router.post("/transfer", adminMiddleware, transfer);
router.post("/deleteAccount", adminMiddleware, deleteAccount);
router.post("/transaction", adminMiddleware, transaction);
router.post("/emailTransaction", adminMiddleware, emailTransaction);
router.post("/userDetail", adminMiddleware, userDetail);
router.post("/updateDetails", adminMiddleware, updateUserDetails);
router.get("/allUsers", adminMiddleware, allUsers);
router.get("/allTransactions", adminMiddleware, allTransactions);
router.post("/logout", logout);
router.get("/adminAuth", adminMiddleware, adminAuth);

export default router;
