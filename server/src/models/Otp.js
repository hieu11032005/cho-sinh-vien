const mongoose = require("mongoose");

// Mã OTP dùng một lần, hết hạn sau 10 phút (NFR03)
const otpSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  purpose: { type: String, enum: ["email", "student"], required: true },
  target: { type: String, required: true }, // địa chỉ email nhận mã
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model("Otp", otpSchema);
