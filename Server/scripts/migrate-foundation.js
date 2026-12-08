// One-time data migration for the "foundation" changes (plan points 2 to 10).
//
//   npm run migrate          shows what would change, writes nothing
//   npm run migrate:apply    saves a backup file, then applies the change
//
// What it does to the existing data:
//   users         money to paise, account numbers, status, gender left empty,
//                 aadhaar and contact stored as text, emails lower-cased,
//                 old account-type spellings fixed
//   transactions  money to paise, transaction IDs, type, counterparty for
//                 transfers, "balance after" (worked out by replaying each
//                 account's history), created date
// It runs once: a record in the "migrations" collection stops a second run,
// which would multiply the money by 100 again.
import "dotenv/config";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import mongoose from "mongoose";
import { legacyAccountTypes } from "../utils/accountTypes.js";
import { newAccountNo } from "../utils/accountNumber.js";
import { MIGRATION_ID } from "../utils/migrations.js";

const apply = process.argv.includes("--apply");

await mongoose.connect(process.env.MONGO_URL);
const db = mongoose.connection.db;
const done = async (code = 0) => {
  await mongoose.disconnect();
  process.exit(code);
};

if (await db.collection("migrations").findOne({ _id: MIGRATION_ID })) {
  console.log(`Migration "${MIGRATION_ID}" was already applied. Nothing to do.`);
  await done();
}

const users = await db.collection("users").find().sort({ _id: 1 }).toArray();
const txs = await db.collection("transactions").find().sort({ _id: 1 }).toArray();
console.log(`${apply ? "APPLYING" : "DRY RUN"}: ${users.length} users, ${txs.length} transactions\n`);

// ---------- users ----------
const usedNumbers = new Set(users.map((u) => u.accountNo).filter(Boolean));
const userSets = new Map(); // _id -> fields to $set
const finalPaise = new Map(); // username -> balance in paise
const problems = [];

for (const u of users) {
  const paise = Math.round(Number(u.amount ?? 0) * 100);
  finalPaise.set(u.username, paise);

  let accountNo = u.accountNo;
  while (!accountNo || (!u.accountNo && usedNumbers.has(accountNo))) accountNo = newAccountNo();
  usedNumbers.add(accountNo);

  const set = {
    amount: paise,
    accountNo,
    status: u.status ?? "active",
    createdAt: u._id.getTimestamp(),
    updatedAt: new Date(),
  };
  if (u.aadhaar != null) set.aadhaar = String(u.aadhaar).trim();
  if (u.contact != null) set.contact = String(u.contact).trim();
  if (u.email) set.email = String(u.email).trim().toLowerCase();
  if (u.acctype && legacyAccountTypes[u.acctype]) set.acctype = legacyAccountTypes[u.acctype];
  userSets.set(u._id, set);

  console.log(
    `  user ${u.username.padEnd(12)} balance ${String(u.amount).padStart(8)} Rs. -> ${String(paise).padStart(8)} paise` +
      `   account ${accountNo}` +
      (set.acctype ? `   type "${u.acctype}" -> "${set.acctype}"` : "")
  );
}

// duplicates that would stop a unique index from being built (email may repeat on purpose)
const dupes = (label, pick) => {
  const seen = new Map();
  for (const u of users) {
    const v = pick(userSets.get(u._id), u);
    if (!v) continue;
    seen.set(v, [...(seen.get(v) ?? []), u.username]);
  }
  for (const [value, names] of seen) {
    if (names.length > 1) problems.push(`${label} "${value}" is used by: ${names.join(", ")}`);
  }
};
dupes("aadhaar", (s, u) => s.aadhaar ?? String(u.aadhaar ?? ""));
dupes("PAN", (s, u) => (u.pan ? String(u.pan).trim().toUpperCase() : ""));

// ---------- transactions ----------
const byId = new Map(txs.map((t) => [String(t._id), t]));
const pairedWith = new Map(); // tx id -> the other side of the same transfer
for (const debit of txs.filter((t) => t.mode === "Debit")) {
  const credit = txs.find(
    (c) =>
      c.mode === "Credit" &&
      !pairedWith.has(String(c._id)) &&
      c.username !== debit.username &&
      c.transdate === debit.transdate &&
      c.transtime === debit.transtime &&
      Number(c.amount) === Number(debit.amount)
  );
  if (credit && !pairedWith.has(String(debit._id))) {
    pairedWith.set(String(debit._id), credit);
    pairedWith.set(String(credit._id), debit);
  }
}

const usedIds = new Set();
const newTxnId = (t) => {
  let id;
  do {
    id = `TXN${t._id.getTimestamp().getTime().toString(36).toUpperCase()}${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
  } while (usedIds.has(id));
  usedIds.add(id);
  return id;
};

const txSets = new Map(); // _id -> fields to $set
const running = new Map(); // username -> balance so far
const seenFirst = new Set();

for (const t of txs) {
  const paise = Math.round(Number(t.amount ?? 0) * 100);
  const sign = t.mode === "Credit" ? 1 : -1;
  const balance = (running.get(t.username) ?? 0) + sign * paise;
  running.set(t.username, balance);

  const other = pairedWith.get(String(t._id));
  let type;
  if (other) type = "Transfer";
  else if (t.mode === "Debit") type = "Withdrawal";
  else type = seenFirst.has(t.username) ? "Deposit" : "Opening deposit";
  seenFirst.add(t.username);

  txSets.set(t._id, {
    txnId: newTxnId(t),
    amount: paise,
    type,
    remarks: "",
    balanceAfter: balance,
    createdAt: t._id.getTimestamp(),
    ...(other ? { counterparty: other.username } : {}),
  });
}

// the replayed history must end at each account's real balance
for (const [username, paise] of finalPaise) {
  const replayed = running.get(username) ?? 0;
  if (replayed !== paise) {
    problems.push(
      `account "${username}": history adds up to ${replayed} paise but the balance is ${paise}. "Balance after" is left empty on its old rows.`
    );
    for (const t of txs.filter((x) => x.username === username)) txSets.get(t._id).balanceAfter = null;
  }
}

const transfers = [...pairedWith.keys()].length / 2;
console.log(`\n  transactions: ${txs.length} (${transfers} transfer pairs found, ${txs.length - transfers * 2} single entries)`);
console.log(problems.length ? `\nNeeds your attention:\n${problems.map((p) => "  - " + p).join("\n")}` : "\nNo problems found.");

if (!apply) {
  console.log("\nNothing was changed. To apply: npm run migrate:apply");
  await done();
}

// ---------- apply ----------
const backupDir = path.resolve("backups");
fs.mkdirSync(backupDir, { recursive: true });
const backupFile = path.join(backupDir, `backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
fs.writeFileSync(backupFile, JSON.stringify({ users, transactions: txs }, null, 2));
console.log(`\nBackup saved: ${backupFile}`);

const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    await db.collection("users").bulkWrite(
      [...userSets].map(([_id, $set]) => ({ updateOne: { filter: { _id }, update: { $set } } })),
      { session }
    );
    await db.collection("transactions").bulkWrite(
      [...txSets].map(([_id, $set]) => ({ updateOne: { filter: { _id }, update: { $set } } })),
      { session }
    );
    await db.collection("migrations").insertOne(
      { _id: MIGRATION_ID, appliedAt: new Date(), users: users.length, transactions: txs.length, backupFile },
      { session }
    );
  });
  console.log("Migration applied. Restart the server if it was running.");
} catch (err) {
  console.error("Migration failed and was rolled back. No data was changed:", err.message);
  await session.endSession();
  await done(1);
}
await session.endSession();
await done();
