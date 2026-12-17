const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const Otp = require("../models/Otp");
const { sendMail } = require("./mailer");

const TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;

async function issueOtp(user, purpose, target) {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  await Otp.deleteMany({ user: user._id, purpose });
  await Otp.create({
    user: user._id,
    purpose,
    target,
    codeHash: await bcrypt.hash(code, 8),
    expiresAt: new Date(Date.now() + TTL_MINUTES * 60000),
  });
  const what = purpose === "email" ? "xác nhận email" : "xác thực sinh viên";
  await sendMail(
    target,
    `Mã ${what} Chợ Sinh Viên: ${code}`,
    `Mã ${what} của bạn là ${code}. Mã có hiệu lực trong ${TTL_MINUTES} phút và chỉ dùng được một lần.\n` +
      `Nếu bạn không yêu cầu mã này, hãy bỏ qua email.`
  );
}

// Trả về bản ghi OTP nếu đúng, ngược lại ném lỗi có message tiếng Việt
async function checkOtp(user, purpose, code) {
  const otp = await Otp.findOne({ user: user._id, purpose });
  if (!otp || otp.expiresAt < new Date()) throw new Error("Mã đã hết hạn, vui lòng gửi lại mã mới.");
  if (otp.attempts >= MAX_ATTEMPTS) throw new Error("Bạn đã nhập sai quá nhiều lần, vui lòng gửi lại mã mới.");
  const ok = await bcrypt.compare(String(code || "").trim(), otp.codeHash);
  if (!ok) {
    otp.attempts += 1;
    await otp.save();
    const left = MAX_ATTEMPTS - otp.attempts;
    throw new Error(left > 0 ? `Mã không đúng, bạn còn ${left} lần thử.` : "Mã không đúng. Bạn đã hết lượt thử, hãy bấm Gửi lại mã.");
  }
  await otp.deleteOne();
  return otp;
}

module.exports = { issueOtp, checkOtp, TTL_MINUTES };
