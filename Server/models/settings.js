import mongoose from "mongoose";

// One document, _id "rates": the interest rates (percent a year) the admin sets.
const settingSchema = new mongoose.Schema({
  _id: String,
  savings: { type: Number, default: 3.5 },
  fd: { type: Number, default: 6.5 },
  rd: { type: Number, default: 6.0 },
  updatedAt: Date,
});

export default mongoose.model("settings", settingSchema);
