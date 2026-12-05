import mongoose from "mongoose";

const otpSchema = mongoose.Schema({
  purpose: { type: String, required: true },
  key: { type: String, required: true },
  hash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  // MongoDB removes the document automatically once this time has passed
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

otpSchema.index({ purpose: 1, key: 1 }, { unique: true });

export default mongoose.model("otps", otpSchema);
