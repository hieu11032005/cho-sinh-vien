// F01 – F04: đăng ký, xác nhận email bằng OTP, đăng nhập, hồ sơ; xác thực sinh viên (tùy chọn)
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const School = require("../models/School");
const { signToken, requireAuth } = require("../lib/auth");
const { issueOtp, checkOtp } = require("../lib/otp");
const { mailDev } = require("../lib/mailer");
// Khi chưa cấu hình SMTP (chạy thử trên máy), nhắc người dùng xem mã ở cửa sổ máy chủ
const devNote = () =>
  !mailDev() ? {}
  : process.env.DEMO_PUBLIC === "1"
    ? { devNote: "Bản chạy thử trên mạng chưa bật gửi email nên không nhận được mã. Vui lòng dùng tài khoản mẫu ghi ở trang Đăng nhập." }
    : { devNote: "Chế độ chạy thử: chưa gửi email thật, mã xác nhận được in ở cửa sổ máy chủ (cửa sổ đen)." };
const PHONE_RE = /^(0|\+84)\d{9}$/;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const otpLimiter = rateLimit({ windowMs: 15 * 60000, limit: 10, message: { message: "Bạn gửi quá nhiều yêu cầu, thử lại sau 15 phút." } });

function isAdminEmail(email) {
  return (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).includes(email);
}

router.post("/register", otpLimiter, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!name) return res.status(400).json({ message: "Vui lòng nhập họ tên." });
  if (name.length < 2 || name.length > 60) return res.status(400).json({ message: "Họ tên cần từ 2 đến 60 ký tự." });
  if (!email) return res.status(400).json({ message: "Vui lòng nhập email." });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Email không đúng định dạng, ví dụ: ten@gmail.com." });
  if (password.length < 8) return res.status(400).json({ message: "Mật khẩu cần ít nhất 8 ký tự." });
  if (password.length > 64) return res.status(400).json({ message: "Mật khẩu tối đa 64 ký tự." });
  if (/\s/.test(password)) return res.status(400).json({ message: "Mật khẩu không được chứa khoảng trắng." });
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return res.status(400).json({ message: "Mật khẩu cần có cả chữ và số." });

  let user = await User.findOne({ email });
  if (user && user.emailVerified) return res.status(409).json({ message: "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác." });
  const passwordHash = await bcrypt.hash(password, 10);
  if (user) Object.assign(user, { name, passwordHash });
  else user = new User({ name, email, passwordHash, role: isAdminEmail(email) ? "admin" : "user" });
  await user.save();
  await issueOtp(user, "email", email);
  res.status(201).json({ message: "Đã gửi mã xác nhận tới email của bạn.", email, ...devNote() });
});

router.post("/verify-email", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản với email này. Hãy đăng ký lại." });
  if (user.emailVerified) return res.status(400).json({ message: "Email này đã được xác nhận, bạn có thể đăng nhập." });
  if (!/^\d{6}$/.test(String(req.body.code || "").trim())) return res.status(400).json({ message: "Mã xác nhận gồm đúng 6 chữ số." });
  try {
    await checkOtp(user, "email", req.body.code);
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
  user.emailVerified = true;
  await user.save();
  res.json({ token: signToken(user), user: user.toPublic() });
});

router.post("/resend-otp", otpLimiter, async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await User.findOne({ email });
  if (user && !user.emailVerified) await issueOtp(user, "email", email);
  res.json({ message: "Nếu email chưa được xác nhận, mã mới đã được gửi.", ...devNote() });
});

const loginLimiter = rateLimit({ windowMs: 15 * 60000, limit: 30, message: { message: "Bạn đăng nhập sai quá nhiều lần, thử lại sau 15 phút." } });
router.post("/login", loginLimiter, async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!email || !password) return res.status(400).json({ message: "Vui lòng nhập đủ email và mật khẩu.", field: !email ? "email" : "password" });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Email không đúng định dạng, ví dụ: ten@gmail.com.", field: "email" });
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "Email này chưa được đăng ký. Hãy kiểm tra lại hoặc đăng ký tài khoản mới.", field: "email" });
  if (!(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ message: "Mật khẩu không đúng. Lưu ý chữ hoa, chữ thường và bộ gõ tiếng Việt.", field: "password" });
  if (user.locked) return res.status(403).json({ message: "Tài khoản đã bị quản trị viên khoá. Liên hệ quản trị viên để được mở lại." });
  if (!user.emailVerified) {
    await issueOtp(user, "email", email);
    return res.status(403).json({ message: "Email chưa được xác nhận. Mã mới đã được gửi.", needVerify: true, email, ...devNote() });
  }
  res.json({ token: signToken(user), user: user.toPublic() });
});

router.get("/me", requireAuth, async (req, res) => {
  await req.user.populate("school");
  res.json({ user: req.user.toPublic() });
});

router.put("/me", requireAuth, async (req, res) => {
  const u = req.user;
  const { name, phone, zalo, showContact, area } = req.body;
  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ message: "Họ tên không được để trống." });
    u.name = String(name).trim();
  }
  if (name !== undefined && String(name).trim().length > 60) return res.status(400).json({ message: "Họ tên tối đa 60 ký tự." });
  const clean = (v) => String(v || "").replace(/[\s.\-]/g, "");
  if (phone !== undefined) {
    if (clean(phone) && !PHONE_RE.test(clean(phone))) return res.status(400).json({ message: "Số điện thoại không hợp lệ: cần 10 số, bắt đầu bằng 0 (ví dụ 0912345678)." });
    u.phone = clean(phone);
  }
  if (zalo !== undefined) {
    if (clean(zalo) && !PHONE_RE.test(clean(zalo))) return res.status(400).json({ message: "Số Zalo không hợp lệ: cần 10 số, bắt đầu bằng 0." });
    u.zalo = clean(zalo);
  }
  if (area !== undefined) {
    if (String(area).trim().length > 80) return res.status(400).json({ message: "Khu vực tối đa 80 ký tự." });
    u.area = String(area).trim();
  }
  if (showContact !== undefined) u.showContact = !!showContact;
  await u.save();
  await u.populate("school");
  res.json({ user: u.toPublic() });
});

// Xác thực sinh viên (tùy chọn): gửi OTP tới email trường thuộc danh sách trường
router.post("/student/request", requireAuth, otpLimiter, async (req, res) => {
  const studentEmail = String(req.body.studentEmail || "").trim().toLowerCase();
  if (!EMAIL_RE.test(studentEmail)) return res.status(400).json({ message: "Email trường không hợp lệ." });
  const domain = studentEmail.split("@")[1];
  const school = await School.findOne({ emailDomain: domain, active: true });
  if (!school) return res.status(400).json({ message: `Đuôi @${domain} chưa có trong danh sách trường được hỗ trợ.` });
  const taken = await User.findOne({ studentEmail, _id: { $ne: req.user._id } });
  if (taken) return res.status(409).json({ message: "Email trường này đã được dùng để xác thực tài khoản khác." });
  await issueOtp(req.user, "student", studentEmail);
  res.json({ message: `Đã gửi mã tới ${studentEmail}.`, school: school.name, ...devNote() });
});

router.post("/student/verify", requireAuth, async (req, res) => {
  let otp;
  try {
    otp = await checkOtp(req.user, "student", req.body.code);
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
  const school = await School.findOne({ emailDomain: otp.target.split("@")[1] });
  Object.assign(req.user, { studentVerified: true, studentEmail: otp.target, school: school && school._id });
  await req.user.save();
  await req.user.populate("school");
  res.json({ user: req.user.toPublic() });
});

module.exports = router;
