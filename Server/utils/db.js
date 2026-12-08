import mongoose from "mongoose";

let transactionsSupported;

// MongoDB transactions need a replica set (Atlas has one). A plain local
// mongod does not, so we detect it once and fall back to running without.
const detectTransactions = async () => {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  return Boolean(hello.setName) || hello.msg === "isdbgrid";
};

// Runs `fn(session)` as one all-or-nothing unit: if anything inside throws,
// every change made inside is rolled back. `session` is null when the
// database cannot do transactions (then the changes are applied one by one).
export const runAtomic = async (fn) => {
  transactionsSupported ??= await detectTransactions();

  if (!transactionsSupported) {
    console.warn(
      "MongoDB has no replica set: running without transactions. Use a replica set (Atlas) in production."
    );
    return fn(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};
