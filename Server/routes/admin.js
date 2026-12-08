import express from "express";
import multer from "multer";

import {
  login,
  form,
  balance,
  deposite,
  withdraw,
  transfer,
  closeAccount,
  freezeAccount,
  unfreezeAccount,
  unlockAccount,
  lookupReceiver,
  requestCustomerOtp,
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
import {
  adminRates,
  saveRates,
  interestPreview,
  interestPost,
  settleAllDue,
  allDeposits,
} from "../controllers/deposits.js";
import { adminAnalytics } from "../controllers/analytics.js";
import {
  adminLoans,
  approveLoanApplication,
  rejectLoanApplication,
} from "../controllers/loans.js";
import {
  listApplications,
  approveApplication,
  rejectApplication,
} from "../controllers/applications.js";
import { adminMiddleware } from "../middlewares/auth.js";
import { authLimiter, otpLimiter, staffOtpLimiter } from "../middlewares/rateLimit.js";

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
router.post("/closeAccount", adminMiddleware, closeAccount);
router.post("/freezeAccount", adminMiddleware, freezeAccount);
router.post("/unfreezeAccount", adminMiddleware, unfreezeAccount);
router.post("/unlockAccount", adminMiddleware, unlockAccount);
router.post("/lookupReceiver", adminMiddleware, lookupReceiver);
router.post("/requestCustomerOtp", adminMiddleware, staffOtpLimiter, requestCustomerOtp);
router.get("/analytics", adminMiddleware, adminAnalytics);
router.get("/loans", adminMiddleware, adminLoans);
router.post("/loans/approve", adminMiddleware, approveLoanApplication);
router.post("/loans/reject", adminMiddleware, rejectLoanApplication);
router.get("/rates", adminMiddleware, adminRates);
router.post("/rates", adminMiddleware, saveRates);
router.post("/interest/preview", adminMiddleware, interestPreview);
router.post("/interest/post", adminMiddleware, interestPost);
router.post("/deposits/settle", adminMiddleware, settleAllDue);
router.get("/deposits", adminMiddleware, allDeposits);
router.get("/applications", adminMiddleware, listApplications);
router.post("/applications/approve", adminMiddleware, approveApplication);
router.post("/applications/reject", adminMiddleware, rejectApplication);
router.post("/transaction", adminMiddleware, transaction);
router.post("/emailTransaction", adminMiddleware, emailTransaction);
router.post("/userDetail", adminMiddleware, userDetail);
router.post("/updateDetails", adminMiddleware, updateUserDetails);
router.get("/allUsers", adminMiddleware, allUsers);
router.get("/allTransactions", adminMiddleware, allTransactions);
router.post("/logout", logout);
router.get("/adminAuth", adminMiddleware, adminAuth);

export default router;
