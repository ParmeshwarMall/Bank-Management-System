import mongoose from "mongoose";

// The data changes described in scripts/migrate-foundation.js (money in paise,
// account numbers, new transaction fields). Until they are applied the app
// must not touch money, because old rows are in rupees and new code reads paise.
export const MIGRATION_ID = "2026-12-foundation";

let ready = false;
let lastCheck = 0;

const check = async () => {
  const db = mongoose.connection.db;
  if (await db.collection("migrations").findOne({ _id: MIGRATION_ID })) return true;

  // A brand-new, empty database has nothing to migrate.
  if ((await db.collection("users").estimatedDocumentCount()) === 0) {
    await db.collection("migrations").insertOne({ _id: MIGRATION_ID, appliedAt: new Date(), note: "empty database" });
    return true;
  }
  return false;
};

// Express middleware: answers 503 until the migration has been applied.
export const requireMigrated = async (req, res, next) => {
  if (!ready && Date.now() - lastCheck > 3000) {
    lastCheck = Date.now();
    ready = await check();
    if (!ready) console.warn("Database not migrated yet. Run: npm run migrate:apply");
  }
  if (ready) return next();
  res.status(503).json({
    message: "The database is being updated. Please try again shortly.",
  });
};
