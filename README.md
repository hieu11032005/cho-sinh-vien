# Chợ Sinh Viên

Nền tảng trao đổi đồ cũ dành cho sinh viên – sản phẩm của dự án học phần Quản lý dự án CNTT, Nhóm 16.

- `server/`: máy chủ Node.js (Express, MongoDB/Mongoose)
- `client/`: giao diện React (Vite)

## Chạy trên máy

Cần Node.js 20 trở lên.

```bash
cd server
npm install
npm run dev          # máy chủ chạy ở http://localhost:4000
```

Khi chưa điền `MONGODB_URI`, máy chủ tự dùng cơ sở dữ liệu tạm trong bộ nhớ (dữ liệu mất khi tắt). Khi chưa điền SMTP, mã OTP được in ra cửa sổ dòng lệnh thay vì gửi email.

Mở cửa sổ dòng lệnh thứ hai:

```bash
cd client
npm install
npm run dev          # giao diện ở http://localhost:5173
```

Cấu hình: sao chép `server/.env.example` thành `server/.env` rồi điền giá trị.

## Kiểm thử nhanh API

```bash
cd server
node test/smoke.js http://localhost:4000 <đường dẫn file log của máy chủ>
```

## Cấu trúc chức năng

| Mã | Chức năng | Mã nguồn chính |
|---|---|---|
| F01 – F04 | Đăng ký email cá nhân, xác nhận OTP, đăng nhập, hồ sơ | `server/src/routes/auth.js`, `client/src/pages/Register.jsx`, `VerifyEmail.jsx`, `Login.jsx`, `Profile.jsx` |
| Xác thực sinh viên (tùy chọn) | OTP gửi tới email trường trong danh sách trường | `server/src/routes/auth.js` (`/student/...`), `Profile.jsx` |
| F05 – F09 | Đăng, sửa, xoá tin; đổi trạng thái, tự ẩn sau 30 ngày; trang chủ; chi tiết | `server/src/routes/listings.js`, `ListingForm.jsx`, `MyListings.jsx`, `Home.jsx`, `Detail.jsx` |
| F10 – F12 | Tìm không dấu, lọc, sắp xếp, phân trang | `server/src/routes/listings.js` (GET `/`), `server/src/lib/text.js`, `Home.jsx` |
| F13 | Quản trị: gỡ tin, khoá tài khoản, danh sách trường | `server/src/routes/admin.js`, `Admin.jsx` |

## Ảnh dữ liệu mẫu

Ảnh trong `server/test/` dùng cho chế độ demo (`SEED_DEMO=1`):

- Ảnh từ [Pexels](https://www.pexels.com/license/) (dùng miễn phí): giáo trình, quạt, xe đạp, áo khoác, giày, bàn học, đèn bàn, balo, tai nghe.
- Ảnh từ Wikimedia Commons:
  - Nồi cơm điện: [Rice-cooker.jpg](https://commons.wikimedia.org/wiki/File:Rice-cooker.jpg), phạm vi công cộng.
  - Máy tính Casio: [Casio fx-580VNX.jpg](https://commons.wikimedia.org/wiki/File:Casio_fx-580VNX.jpg), tác giả Hoangnguyenngo71, giấy phép CC BY-SA 4.0.
  - Ấm siêu tốc: [2023 Czajnik elektryczny Bosch (1).jpg](https://commons.wikimedia.org/wiki/File:2023_Czajnik_elektryczny_Bosch_(1).jpg), tác giả Jacek Halicki, giấy phép CC BY-SA 4.0.
