// F05 – F12: đăng tin, sửa/xoá, đổi trạng thái, trang chủ, chi tiết, tìm kiếm, lọc, sắp xếp, phân trang
const router = require("express").Router();
const Listing = require("../models/Listing");
const User = require("../models/User");
const { CATEGORIES, CONDITIONS, LIFETIME_DAYS } = Listing;
const { requireAuth } = require("../lib/auth");
const { upload, saveImage } = require("../lib/upload");
const { normalize, escapeRegex } = require("../lib/text");

const PAGE_SIZE = 12;
const SELLER_FIELDS = "name email phone zalo showContact area studentVerified school locked";

function publicFilter() {
  return { status: "dang_ban", expiresAt: { $gt: new Date() } };
}

// Thông tin liên hệ chỉ trả về cho người đã đăng nhập (NFR05)
function shape(listing, viewer) {
  const o = listing.toObject();
  const s = o.seller || {};
  o.seller = { id: s._id, name: s.name, area: s.area, studentVerified: s.studentVerified, school: s.school };
  if (viewer && s._id) {
    o.seller.email = s.email;
    if (s.showContact) Object.assign(o.seller, { phone: s.phone, zalo: s.zalo });
  }
  o.isOwner = !!(viewer && s._id && String(viewer._id) === String(s._id));
  o.expired = new Date(o.expiresAt) <= new Date();
  delete o.searchText;
  return o;
}

function validate(body, partial = false) {
  const out = {};
  const need = (k) => !partial || body[k] !== undefined;
  if (need("title")) {
    out.title = String(body.title || "").trim();
    if (out.title.length < 5) return { error: "Tiêu đề cần ít nhất 5 ký tự." };
    if (out.title.length > 100) return { error: "Tiêu đề tối đa 100 ký tự." };
  }
  if (need("description")) {
    out.description = String(body.description || "").trim();
    if (out.description.length < 10) return { error: "Mô tả cần ít nhất 10 ký tự, nêu rõ tình trạng đồ." };
    if (out.description.length > 2000) return { error: "Mô tả tối đa 2000 ký tự." };
  }
  if (need("price")) {
    out.price = Number(body.price);
    if (String(body.price ?? "").trim() === "" || !Number.isFinite(out.price)) return { error: "Vui lòng nhập giá bằng số." };
    if (out.price < 0) return { error: "Giá không được âm." };
    if (!Number.isInteger(out.price)) return { error: "Giá phải là số nguyên (đồng)." };
    if (out.price > 100000000) return { error: "Giá tối đa 100.000.000 đồng; hãy kiểm tra lại số 0." };
  }
  if (need("category")) {
    if (!CATEGORIES.includes(body.category)) return { error: "Vui lòng chọn danh mục." };
    out.category = body.category;
  }
  if (need("condition")) {
    if (!CONDITIONS.includes(body.condition)) return { error: "Vui lòng chọn tình trạng đồ." };
    out.condition = body.condition;
  }
  if (need("area")) {
    out.area = String(body.area || "").trim();
    if (!out.area) return { error: "Vui lòng nhập khu vực giao dịch." };
    if (out.area.length > 80) return { error: "Khu vực tối đa 80 ký tự." };
  }
  return { data: out };
}

// Bản chạy thử công khai: cho trang Đăng nhập hiện sẵn tài khoản mẫu
const DEMO_ACCOUNTS = [
  { label: "Người bán có nhãn sinh viên", email: "mau@demo.local", password: "matkhau123" },
  { label: "Người bán thứ hai", email: "sv@demo.local", password: "matkhau123" },
];
router.get("/meta", (_req, res) =>
  res.json({ categories: CATEGORIES, conditions: CONDITIONS, lifetimeDays: LIFETIME_DAYS, demoAccounts: process.env.SEED_DEMO === "1" ? DEMO_ACCOUNTS : [] })
);

// F08, F10 – F12: danh sách, tìm kiếm không dấu, lọc, sắp xếp, phân trang
router.get("/", async (req, res) => {
  const q = publicFilter();
  const { keyword, category, minPrice, maxPrice, area, school, sort } = req.query;
  if (keyword && normalize(keyword)) q.searchText = { $regex: escapeRegex(normalize(keyword)) };
  if (category && CATEGORIES.includes(category)) q.category = category;
  const lo = Number(minPrice), hi = Number(maxPrice);
  if ((minPrice && !Number.isFinite(lo)) || (maxPrice && !Number.isFinite(hi))) return res.status(400).json({ message: "Khoảng giá phải là số." });
  if (minPrice && maxPrice && lo > hi) return res.status(400).json({ message: "\"Giá từ\" đang lớn hơn \"Giá đến\"." });
  if (minPrice || maxPrice) {
    q.price = {};
    if (minPrice) q.price.$gte = lo;
    if (maxPrice) q.price.$lte = hi;
  }
  // Ẩn tin của tài khoản đã bị khoá
  const lockedIds = await User.find({ locked: true }).distinct("_id");
  if (lockedIds.length) q.seller = { $nin: lockedIds };
  if (area) q.area = { $regex: escapeRegex(String(area).trim()), $options: "i" };
  if (school) q.school = school;
  const sorts = { newest: { createdAt: -1 }, price_asc: { price: 1, createdAt: -1 }, price_desc: { price: -1, createdAt: -1 } };
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const [items, total] = await Promise.all([
    Listing.find(q).sort(sorts[sort] || sorts.newest).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).populate("seller", SELLER_FIELDS).populate("school", "name"),
    Listing.countDocuments(q),
  ]);
  res.json({ items: items.map((l) => shape(l, req.user)), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
});

router.get("/mine", requireAuth, async (req, res) => {
  const items = await Listing.find({ seller: req.user._id }).sort({ createdAt: -1 }).populate("seller", SELLER_FIELDS).populate("school", "name");
  res.json({ items: items.map((l) => shape(l, req.user)) });
});

// F09: chi tiết tin
router.get("/:id", async (req, res) => {
  const l = await Listing.findById(req.params.id).populate("seller", SELLER_FIELDS).populate("school", "name").catch(() => null);
  if (!l || !l.seller) return res.status(404).json({ message: "Không tìm thấy tin. Có thể tin đã bị xoá." });
  const isOwner = req.user && String(req.user._id) === String(l.seller._id);
  const isAdmin = req.user && req.user.role === "admin";
  const visible = (l.status === "dang_ban" || l.status === "da_ban") && !l.seller.locked;
  if (!visible && !isOwner && !isAdmin) return res.status(404).json({ message: "Tin không còn hiển thị." });
  res.json({ item: shape(l, req.user) });
});

// F05: đăng tin
router.post("/", requireAuth, upload.single("image"), async (req, res) => {
  const v = validate(req.body);
  if (v.error) return res.status(400).json({ message: v.error });
  if (!req.file) return res.status(400).json({ message: "Vui lòng chọn một ảnh thật của món đồ." });
  const image = await saveImage(req.file);
  const l = await Listing.create({ ...v.data, image, seller: req.user._id, school: req.user.school || null });
  await l.populate("seller", SELLER_FIELDS);
  res.status(201).json({ item: shape(l, req.user) });
});

async function ownListing(req, res) {
  const l = await Listing.findById(req.params.id).catch(() => null);
  if (!l) return res.status(404).json({ message: "Không tìm thấy tin." }) && null;
  if (String(l.seller) !== String(req.user._id)) return res.status(403).json({ message: "Bạn chỉ được sửa tin của mình." }) && null;
  if (l.status === "bi_go") return res.status(403).json({ message: "Tin đã bị quản trị viên gỡ." }) && null;
  return l;
}

// F06: sửa tin
router.put("/:id", requireAuth, upload.single("image"), async (req, res) => {
  const l = await ownListing(req, res);
  if (!l) return;
  const v = validate(req.body, true);
  if (v.error) return res.status(400).json({ message: v.error });
  Object.assign(l, v.data);
  if (req.file) l.image = await saveImage(req.file);
  await l.save();
  await l.populate("seller", SELLER_FIELDS);
  res.json({ item: shape(l, req.user) });
});

// F07: đổi trạng thái; gia hạn thêm 30 ngày khi đăng lại
router.patch("/:id/status", requireAuth, async (req, res) => {
  const l = await ownListing(req, res);
  if (!l) return;
  const { status, renew } = req.body;
  if (status) {
    if (!["dang_ban", "da_ban", "an"].includes(status)) return res.status(400).json({ message: "Trạng thái không hợp lệ." });
    l.status = status;
  }
  if (renew) l.expiresAt = new Date(Date.now() + LIFETIME_DAYS * 86400000);
  await l.save();
  await l.populate("seller", SELLER_FIELDS);
  res.json({ item: shape(l, req.user) });
});

// F06: xoá tin
router.delete("/:id", requireAuth, async (req, res) => {
  const l = await ownListing(req, res);
  if (!l) return;
  await l.deleteOne();
  res.json({ message: "Đã xoá tin." });
});

module.exports = router;
