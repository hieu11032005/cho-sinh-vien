const jwt = require("jsonwebtoken");
const User = require("../models/User");

const SECRET = () => process.env.JWT_SECRET || "dev-secret-doi-khi-trien-khai";

function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, SECRET(), { expiresIn: "7d" });
}

// Gắn req.user nếu có token hợp lệ; không bắt buộc đăng nhập
async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) {
    try {
      const { id } = jwt.verify(token, SECRET());
      const user = await User.findById(id);
      if (user && !user.locked) req.user = user;
    } catch (_) {
      /* token sai hoặc hết hạn: coi như chưa đăng nhập */
    }
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ message: "Bạn cần đăng nhập." });
  if (!req.user.emailVerified) return res.status(403).json({ message: "Bạn cần xác nhận email trước." });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") return res.status(403).json({ message: "Chỉ quản trị viên được thực hiện." });
  next();
}

module.exports = { signToken, optionalAuth, requireAuth, requireAdmin };
