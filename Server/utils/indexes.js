import User from "../models/users.js";
import Transaction from "../models/transactions.js";
import Application from "../models/applications.js";

// Creates every index the models declare, one by one. A failure (for example
// two old accounts that share an email) is reported clearly and the rest still
// get created, so the app keeps running and the problem is easy to find.
export const ensureIndexes = async () => {
  for (const model of [User, Transaction, Application]) {
    for (const [fields, options] of model.schema.indexes()) {
      try {
        await model.collection.createIndex(fields, options);
      } catch (err) {
        console.warn(
          `Index ${JSON.stringify(fields)} on "${model.collection.name}" was not created: ${err.message}`
        );
      }
    }
  }
};
