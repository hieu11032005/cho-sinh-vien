// Kiểm thử nhanh API: node test/smoke.js http://localhost:4011 <file log máy chủ>
const fs = require("fs");
const BASE = (process.argv[2] || "http://localhost:4000") + "/api";
const LOG = process.argv[3];
let pass = 0, fail = 0;
const ok = (cond, msg) => { cond ? pass++ : fail++; console.log(`${cond ? "ĐẠT " : "LỖI "} ${msg}`); };
const lastOtp = () => [...fs.readFileSync(LOG, "utf8").matchAll(/là (\d{6})/g)].pop()[1];
async function call(method, path, { token, body, form } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  let payload;
  if (form) payload = form;
  else if (body) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  const r = await fetch(BASE + path, { method, headers, body: payload });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
async function account(name, email) {
  await call("POST", "/auth/register", { body: { name, email, password: "matkhau123" } });
  const r = await call("POST", "/auth/verify-email", { body: { email, code: lastOtp() } });
  return r.data.token;
}
function listingForm(fields) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  f.append("image", new Blob([fs.readFileSync(__dirname + "/anh-mau.jpg")], { type: "image/jpeg" }), "anh.jpg");
  return f;
}
(async () => {
  const email = `sv${Date.now()}@gmail.com`;
  let r = await call("POST", "/auth/register", { body: { name: "Nguyễn Văn A", email, password: "123" } });
  ok(r.status === 400, "F01 từ chối mật khẩu dưới 8 ký tự");
  await call("POST", "/auth/register", { body: { name: "Nguyễn Văn A", email, password: "matkhau123" } });
  r = await call("POST", "/auth/verify-email", { body: { email, code: "000000" } });
  ok(r.status === 400, "F02 từ chối mã OTP sai");
  r = await call("POST", "/auth/login", { body: { email, password: "matkhau123" } });
  ok(r.status === 403 && r.data.needVerify, "F03 chưa xác nhận email thì không đăng nhập được");
  r = await call("POST", "/auth/verify-email", { body: { email, code: lastOtp() } });
  ok(r.status === 200 && r.data.token, "F02 xác nhận email bằng OTP đúng");
  r = await call("POST", "/auth/login", { body: { email, password: "sai-mat-khau" } });
  ok(r.status === 401, "F03 từ chối mật khẩu sai");
  r = await call("POST", "/auth/login", { body: { email, password: "matkhau123" } });
  const A = r.data.token; ok(!!A, "F03 đăng nhập thành công");
  r = await call("PUT", "/auth/me", { token: A, body: { phone: "0912345678", zalo: "0912345678", area: "KTX" } });
  ok(r.data.user && r.data.user.phone === "0912345678", "F04 cập nhật hồ sơ");

  r = await call("POST", "/auth/student/request", { token: A, body: { studentEmail: "abc@gmail.com" } });
  ok(r.status === 400, "Xác thực SV: từ chối email không thuộc trường trong danh sách");
  r = await call("POST", "/auth/student/request", { token: A, body: { studentEmail: `sv${Date.now()}@hvnh.edu.vn` } });
  ok(r.status === 200, "Xác thực SV: gửi OTP tới email trường");
  r = await call("POST", "/auth/student/verify", { token: A, body: { code: lastOtp() } });
  ok(r.data.user && r.data.user.studentVerified, "Xác thực SV: gắn nhãn sinh viên đã xác thực");

  r = await call("POST", "/listings", { token: A, form: listingForm({ title: "Quạt", description: "ngắn", price: 1, category: "Khác", condition: "Mới", area: "KTX" }) });
  ok(r.status === 400, "F05 từ chối tin thiếu thông tin");
  r = await call("POST", "/listings", { token: A, form: listingForm({ title: "Quạt điện Senko còn tốt", description: "Quạt dùng một năm, chạy êm, còn bảo hành", price: 150000, category: "Đồ điện, gia dụng", condition: "Đã qua sử dụng", area: "KTX Học viện" }) });
  ok(r.status === 201, "F05 đăng tin có ảnh");
  const id = r.data.item && r.data.item._id;
  await call("POST", "/listings", { token: A, form: listingForm({ title: "Giáo trình Kinh tế lượng", description: "Sách sạch, không ghi chép", price: 40000, category: "Giáo trình, sách", condition: "Như mới", area: "Chùa Bộc" }) });

  r = await call("GET", "/listings?keyword=quat%20dien");
  ok(r.data.total === 1 && !r.data.items[0].seller.phone, "F10 tìm không dấu; ẩn liên hệ khi chưa đăng nhập");
  r = await call("GET", "/listings?keyword=senko", { token: A });
  ok(r.data.items[0].seller.phone === "0912345678", "F09 hiện liên hệ khi đã đăng nhập");
  r = await call("GET", "/listings?maxPrice=100000");
  ok(r.data.total === 1 && r.data.items[0].price === 40000, "F11 lọc theo khoảng giá");
  r = await call("GET", "/listings?category=" + encodeURIComponent("Giáo trình, sách"));
  ok(r.data.total === 1, "F11 lọc theo danh mục");
  r = await call("GET", "/listings?sort=price_desc");
  ok(r.data.items[0].price >= r.data.items[r.data.items.length - 1].price, "F12 sắp xếp theo giá");
  r = await call("GET", `/listings/${id}`);
  ok(r.status === 200 && r.data.item.title.startsWith("Quạt"), "F09 xem chi tiết tin");

  const B = await account("Người khác", `kh${Date.now()}@gmail.com`);
  r = await call("PUT", `/listings/${id}`, { token: B, form: listingForm({ title: "Sửa trộm tin" }) });
  ok(r.status === 403, "F06 người khác không sửa được tin");
  r = await call("DELETE", `/listings/${id}`, { token: B });
  ok(r.status === 403, "F06 người khác không xoá được tin");
  r = await call("PATCH", `/listings/${id}/status`, { token: A, body: { status: "da_ban" } });
  ok(r.data.item.status === "da_ban", "F07 đánh dấu đã bán");
  r = await call("GET", "/listings?keyword=senko");
  ok(r.data.total === 0, "F08 tin đã bán không còn trên trang chủ");

  const ADM = await account("Quản trị", "admin@gmail.com");
  r = await call("GET", "/admin/stats", { token: A });
  ok(r.status === 403, "F13 người thường không vào được trang quản trị");
  const list = await call("GET", "/listings?keyword=giao%20trinh");
  const gid = list.data.items[0]._id;
  r = await call("PATCH", `/admin/listings/${gid}`, { token: ADM, body: { action: "remove", reason: "Thử nghiệm" } });
  ok(r.data.item && r.data.item.status === "bi_go", "F13 quản trị viên gỡ tin");
  const users = await call("GET", "/admin/users", { token: ADM });
  const uid = users.data.items.find((u) => u.email === email).id;
  await call("PATCH", `/admin/users/${uid}`, { token: ADM, body: { locked: true } });
  r = await call("POST", "/auth/login", { body: { email, password: "matkhau123" } });
  ok(r.status === 403, "F13 tài khoản bị khoá không đăng nhập được");
  console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);
  process.exit(fail ? 1 : 0);
})();
