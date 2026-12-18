// Dữ liệu mẫu cho buổi trình diễn (bật bằng SEED_DEMO=1)
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Listing = require("./models/Listing");
const School = require("./models/School");
const { LOCAL_DIR } = require("./lib/upload");

const IMG_DIR = path.join(__dirname, "..", "test");
const PASSWORD = "matkhau123";

// Ảnh của tin mẫu nằm trong thư mục uploads; trên máy chủ thuê ngoài thư mục này bị xoá mỗi lần khởi động lại,
// nên lần khởi động nào cũng chép lại ảnh mẫu
function copyDemoImages() {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  for (const f of fs.readdirSync(IMG_DIR).filter((n) => n.endsWith(".jpg") && n !== "anh-mau.jpg"))
    fs.copyFileSync(path.join(IMG_DIR, f), path.join(LOCAL_DIR, `demo-${f}`));
}

async function seedDemo() {
  copyDemoImages();
  if (await User.exists({ email: "admin@demo.local" })) return;
  let school = await School.findOne({ active: true });
  if (!school) school = await School.create({ name: "Học viện Ngân hàng", emailDomain: "hvnh.edu.vn" });
  const hash = await bcrypt.hash(PASSWORD, 10);
  // Khi mở link công khai, đặt DEMO_ADMIN_PASSWORD để tài khoản quản trị không dùng mật khẩu mẫu
  const adminHash = process.env.DEMO_ADMIN_PASSWORD ? await bcrypt.hash(process.env.DEMO_ADMIN_PASSWORD, 10) : hash;
  await User.create({ name: "Quản trị viên", email: "admin@demo.local", passwordHash: adminHash, emailVerified: true, role: "admin" });
  const seller = await User.create({
    name: "Người dùng mẫu", email: "mau@demo.local", passwordHash: hash, emailVerified: true, area: "KTX",
    studentVerified: !!school, school: school ? school._id : null,
  });
  const seller2 = await User.create({
    name: "Sinh viên mẫu", email: "sv@demo.local", passwordHash: hash, emailVerified: true, area: "Chùa Bộc",
  });
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  // [tiêu đề, mô tả, giá, danh mục, tình trạng, khu vực, ảnh, người bán]
  const items = [
    ["Tai nghe chụp tai có dây", "Âm thanh tốt, đệm tai còn êm, dây không bị đứt gãy", 120000, "Khác", "Đã qua sử dụng", "Chùa Bộc", "tai-nghe.jpg", seller2],
    ["Ấm siêu tốc Bosch 1,7L", "Thân thuỷ tinh, đun sôi nhanh, tự ngắt khi sôi, còn hộp", 80000, "Đồ điện, gia dụng", "Như mới", "KTX Học viện", "am-sieu-toc.jpg", seller],
    ["Balo đi học màu đen", "Balo vải chống nước, nhiều ngăn, vừa laptop 14 inch", 100000, "Dụng cụ học tập", "Đã qua sử dụng", "Khương Trung", "balo.jpg", seller2],
    ["Máy tính Casio fx-580VN X", "Máy chính hãng, đủ chức năng, phím bấm nhạy, dùng thi được", 250000, "Dụng cụ học tập", "Cũ, còn dùng tốt", "KTX Học viện", "casio.jpg", seller],
    ["Đèn bàn học chống cận", "Đèn LED 3 chế độ sáng, gập gọn được", 70000, "Đồ dùng phòng trọ", "Như mới", "Chùa Bộc", "den-ban.jpg", seller2],
    ["Bàn học gỗ trắng", "Bàn 80 x 50 cm, chắc chắn, hợp phòng trọ nhỏ; tự vận chuyển", 250000, "Đồ dùng phòng trọ", "Đã qua sử dụng", "Khương Trung", "ban-hoc.jpg", seller],
    ["Giày vải size 40", "Đi được vài lần, không vừa chân nên để lại", 80000, "Quần áo, giày dép", "Như mới", "Chùa Bộc", "giay.jpg", seller2],
    ["Áo khoác nam size L", "Áo dạ mỏng màu xám, mặc mùa thu đông, đã giặt sạch", 90000, "Quần áo, giày dép", "Đã qua sử dụng", "KTX Học viện", "ao-khoac.jpg", seller],
    ["Giáo trình Kinh tế lượng", "Sách sạch, không ghi chép, bìa còn mới", 40000, "Giáo trình, sách", "Như mới", "KTX Học viện", "giao-trinh.jpg", seller],
    ["Quạt điện Senko còn tốt", "Dùng một năm, chạy êm, còn bảo hành 3 tháng", 150000, "Đồ điện, gia dụng", "Đã qua sử dụng", "Chùa Bộc", "quat.jpg", seller],
    ["Xe đạp Thống Nhất", "Xe đi học, phanh tốt, lốp mới thay", 650000, "Xe đạp, xe máy", "Cũ, còn dùng tốt", "Khương Trung", "xe-dap.jpg", seller],
    ["Nồi cơm điện 1L", "Nấu cơm ngon, không bị dính", 120000, "Đồ điện, gia dụng", "Đã qua sử dụng", "KTX Học viện", "noi-com.jpg", seller],
  ];
  for (const [title, description, price, category, condition, area, img, who] of items) {
    const name = `demo-${img}`;
    await Listing.create({ title, description, price, category, condition, area, image: `/uploads/${name}`, seller: who._id, school: who.school || null });
  }
  console.log("\nDữ liệu mẫu đã sẵn sàng. Tài khoản đăng nhập thử:");
  console.log(`  Quản trị viên : admin@demo.local / ${process.env.DEMO_ADMIN_PASSWORD ? "(mật khẩu riêng)" : PASSWORD}`);
  console.log(`  Người dùng    : mau@demo.local   / ${PASSWORD}\n`);
}

module.exports = { seedDemo };
