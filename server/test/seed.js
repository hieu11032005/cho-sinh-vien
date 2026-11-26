// Tạo dữ liệu mẫu để xem giao diện: node test/seed.js http://localhost:4011 <file log máy chủ>
const fs = require("fs");
const B = (process.argv[2] || "http://localhost:4000") + "/api";
const LOG = process.argv[3];
const otp = () => [...fs.readFileSync(LOG, "utf8").matchAll(/là (\d{6})/g)].pop()[1];
async function j(method, path, body, token, form) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  let payload;
  if (form) payload = form;
  else if (body) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  return (await fetch(B + path, { method, headers, body: payload })).json();
}
(async () => {
  await j("POST", "/auth/register", { name: "Trần Minh Long", email: "long@gmail.com", password: "matkhau123" });
  const { token } = await j("POST", "/auth/verify-email", { email: "long@gmail.com", code: otp() });
  await j("PUT", "/auth/me", { phone: "0912345678", zalo: "0912345678", area: "KTX Học viện Ngân hàng" }, token);
  const items = [
    ["Giáo trình Kinh tế lượng", "Sách sạch, không ghi chép, bìa còn mới", 40000, "Giáo trình, sách", "Như mới", "KTX Học viện"],
    ["Quạt điện Senko còn tốt", "Dùng một năm, chạy êm, còn bảo hành 3 tháng", 150000, "Đồ điện, gia dụng", "Đã qua sử dụng", "Chùa Bộc"],
    ["Xe đạp Thống Nhất", "Xe đi học, phanh tốt, lốp mới thay", 650000, "Xe đạp, xe máy", "Cũ, còn dùng tốt", "Khương Trung"],
    ["Nồi cơm điện Sharp 1L", "Nấu cơm ngon, không bị dính", 120000, "Đồ điện, gia dụng", "Đã qua sử dụng", "KTX Học viện"],
  ];
  for (const it of items) {
    const f = new FormData();
    ["title", "description", "price", "category", "condition", "area"].forEach((k, n) => f.append(k, it[n]));
    f.append("image", new Blob([fs.readFileSync(__dirname + "/anh-mau.jpg")], { type: "image/jpeg" }), "a.jpg");
    const r = await j("POST", "/listings", null, token, f);
    console.log(r.item ? `Đã tạo: ${r.item.title}` : r);
  }
})();
