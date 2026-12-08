# Bharat Bank: Functionality Plan

Each point has a number. To skip a point, say its number. Points are done one by one,
in order, and each one is shown for an "ok" before the next starts.

Status key: `[ ]` to do, `[x]` done and tested, `[-]` skipped.

## Before starting

- **Points 2 and 4** change the database shape, so the 4 existing customers need a migration
  script. Take a database backup first. The script is shown before it is run.
- **Point 16** needs a Google reCAPTCHA **secret key**.
- **Point 9:** decide whether gender is saved or removed from the form.

---

## Phase 1: Foundation (the rest builds on this)

- [x] **1. Clean API responses.** Correct HTTP status codes and JSON `{ message }` on errors. Update every client page to match.
- [x] **2. Money as integers (paise).** Rs. 10.50 is stored as 1050. Migrate the existing data.
- [x] **3. New transaction record.** Transaction ID, remarks, counterparty name and "balance after". Statement tables and PDFs get these columns. *(needs 2)*
- [x] **4. Account number.** A unique number per customer. Transfers can use it. Existing customers get one.
- [x] **5. "Close account" instead of delete.** History is kept. A closed account cannot log in or transfer.
- [x] **6. Unique checks.** Aadhaar and PAN can each be used only once (plus username and account number). Email may repeat, because family members often share one.
- [x] **7. Transfers as one safe step.** A crash in the middle never leaves half a transfer.
- [x] **8. Change password for customers.** After login, with the old password.
- [x] **9. Gender.** Saved (Male, Female, Other) and shown in customer details.
- [x] **10. Account types.** Spelling fixed and the list enforced on the server. Salary, FD, RD and NRI are still labels only; they become real in point 24.

## Phase 2: Safety and trust

- [x] **11. Sign-up needs approval.** Public sign-ups stay "pending" until an admin approves or rejects. "Pending applications" list on the admin dashboard.
- [-] **12. Staff accounts in the database.** Hashed passwords and roles (admin, teller). The hardcoded `.env` admin goes away.
- [-] **13. Audit log.** Who did what and when, with an admin page. *(needs 12)*
- [x] **14. No customer password for staff.** Balance and customer details need no password (photo and signature are shown to check ID). Withdraw, transfer, close and update-details need a code emailed to the customer, tied to the exact action. (Option A: single admin, so 12 and 13 are skipped.)
- [ ] **15. Same message for wrong username or password,** so nobody can find out which usernames exist.
- [ ] **16. Verify reCAPTCHA on the server.** *(needs the secret key)*
- [x] **17. Lock the account for a while after repeated wrong logins.**
- [ ] **18. Transfer PIN and daily transfer limit.** A separate 4 or 6 digit PIN. *(needs 3)*
- [ ] **19. Saved payees (beneficiaries).** *(needs 4)*
- [x] **20. Show the receiver's name before sending,** with a confirm step. *(needs 4)*
- [x] **21. Email alerts.** On every debit and credit, new login, and password or email change.
- [ ] **22. OTP check when changing email.**
- [x] **23. Freeze and unfreeze an account** (admin). A frozen account cannot send or pay out money.

## Phase 3: Banking features

- [x] **24. Interest, FD and RD.** Monthly interest on savings with an admin-set rate, and fixed and recurring deposits with maturity. *(needs 3)*
- [x] **25. EMI calculator.** A page where you enter loan amount, rate and years. Runs in the browser.
- [x] **26. Loan module.** Customer applies, admin approves or rejects, EMI schedule is shown. *(25 first is nicer)*
- [ ] **27. Statement filters.** Date range and Credit/Debit, plus a bank header on the PDF. *(needs 3)*
- [x] **28. Admin dashboard charts.** Daily deposits and withdrawals, new accounts per week, top balances. Built with plain SVG, no library.
- [x] **29. Small spending chart on the customer dashboard** for the last 30 days. *(needs 3)*
- [ ] **30. Contact form saved in the database.** Complaints or tickets that admin can see and update.
- [ ] **31. Hindi / English switch.**

## Phase 4: Quality

- [ ] **32. Input validation (Zod)** on every server route.
- [ ] **33. Tests (Jest and Supertest)** for login, OTP, transfer, deposit and the other important routes.
- [ ] **34. API docs (Swagger).**
- [ ] **35. Proper server error handling and logging.**
- [ ] **36. Server-side pagination and search** for the admin lists.
- [ ] **37. README.** Setup steps and the full list of `.env` variables.
- [ ] **38. Docker and deployment config.** Render and Netlify settings: `CLIENT_ORIGIN`, `ADMIN_*`, `TRUST_PROXY`.

---

## Suggested minimum set

If not everything is wanted: **1, 2, 3, 4, 5, 7, 8, 11, 12, 13, 15, 19, 20, 21, 25, 27, 28, 33, 37.**

## Decisions

| Point | Decision | Answer |
|---|---|---|
| 2, 4 | Migrate the 4 existing customers (after a backup)? Run `npm run migrate:apply` in `Server/`. | |
| 9 | Save gender, or remove it? | |
| 16 | Do you have a reCAPTCHA secret key? | |
| All | Which points to skip? | |
