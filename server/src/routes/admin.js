// F13: trang quản trị – gỡ tin vi phạm, khoá tài khoản, quản lý danh sách trường
const router = require("express").Router();
const User = require("../models/User");
const Listing = require("../models/Listing");
const School = require("../models/School");
const { requireAuth, requireAdmin } = require("../lib/auth");

router.get("/schools", async (_req, res) => {
  res.json({ items: await School.find({ active: true }).sort({ name: 1 }) });
});

router.use(requireAuth, requireAdmin);

router.get("/stats", async (_req, res) => {
  const [users, listings, active] = await Promise.all([
    User.countDocuments(),
    Listing.countDocuments(),
    Listing.countDocuments({ status: "dang_ban", expiresAt: { $gt: new Date() } }),
  ]);
  res.json({ users, listings, active });
});

router.get("/listings", async (req, res) => {
  const q = req.query.status ? { status: req.query.status } : {};
  const items = await Listing.find(q).sort({ createdAt: -1 }).limit(200).populate("seller", "name email");
  res.json({ items });
});

router.patch("/listings/:id", async (req, res) => {
  const l = await Listing.findById(req.params.id).catch(() => null);
  if (!l) return res.status(404).json({ message: "Không tìm thấy tin." });
  if (req.body.action === "remove") {
    l.status = "bi_go";
    l.removedReason = String(req.body.reason || "Vi phạm quy định").trim();
  } else if (req.body.action === "restore") {
    l.status = "dang_ban";
    l.removedReason = "";
  } else return res.status(400).json({ message: "Thao tác không hợp lệ." });
  await l.save();
  res.json({ item: l });
});

router.get("/users", async (_req, res) => {
  const items = await User.find().sort({ createdAt: -1 }).limit(300).populate("school", "name");
  res.json({ items: items.map((u) => u.toPublic()) });
});

router.patch("/users/:id", async (req, res) => {
  const u = await User.findById(req.params.id).catch(() => null);
  if (!u) return res.status(404).json({ message: "Không tìm thấy tài khoản." });
  if (String(u._id) === String(req.user._id)) return res.status(400).json({ message: "Không thể tự khoá tài khoản của mình." });
  u.locked = !!req.body.locked;
  await u.save();
  res.json({ user: u.toPublic() });
});

router.post("/schools", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const emailDomain = String(req.body.emailDomain || "").trim().toLowerCase().replace(/^@/, "");
  if (!name || !emailDomain.includes(".")) return res.status(400).json({ message: "Cần tên trường và đuôi email, ví dụ hvnh.edu.vn." });
  const s = await School.findOneAndUpdate({ emailDomain }, { name, emailDomain, active: true }, { upsert: true, new: true });
  res.status(201).json({ item: s });
});

router.delete("/schools/:id", async (req, res) => {
  await School.findByIdAndUpdate(req.params.id, { active: false });
  res.json({ message: "Đã ẩn trường khỏi danh sách." });
});

module.exports = router;
