require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { optionalAuth } = require("./lib/auth");
const { LOCAL_DIR } = require("./lib/upload");
const School = require("./models/School");

async function connectDb() {
  let uri = process.env.MONGODB_URI;
  // Cho phép để mật khẩu cơ sở dữ liệu ở biến riêng MONGODB_PASSWORD, thay vào chỗ <db_password> trong chuỗi kết nối
  if (uri && process.env.MONGODB_PASSWORD) uri = uri.replace("<db_password>", encodeURIComponent(process.env.MONGODB_PASSWORD));
  if (!uri) {
    // Chạy trên máy khi chưa có MongoDB Atlas: dùng cơ sở dữ liệu tạm trong bộ nhớ
    const { MongoMemoryServer } = require("mongodb-memory-server");
    const mem = await MongoMemoryServer.create();
    uri = mem.getUri();
    console.log("Đang dùng cơ sở dữ liệu tạm trong bộ nhớ (dữ liệu mất khi tắt máy chủ).");
  }
  await mongoose.connect(uri);
}

async function seedSchools() {
  // DEFAULT_SCHOOL="Học viện Ngân hàng|hvnh.edu.vn"
  const [name, domain] = (process.env.DEFAULT_SCHOOL || "").split("|");
  if (name && domain) await School.updateOne({ emailDomain: domain.trim().toLowerCase() }, { name: name.trim(), active: true }, { upsert: true });
}

async function main() {
  await connectDb();
  await seedSchools();
  if (process.env.SEED_DEMO === "1") await require("./demo").seedDemo();
  const app = express();
  // Chạy sau proxy/tunnel: lấy đúng IP người dùng để giới hạn số lần thử theo từng người
  if (process.env.TRUST_PROXY) app.set("trust proxy", 1);
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(optionalAuth);
  app.use("/uploads", express.static(LOCAL_DIR));
  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/listings", require("./routes/listings"));
  app.use("/api/admin", require("./routes/admin"));

  // Phục vụ giao diện đã build (khi triển khai chung một dịch vụ)
  const dist = path.join(__dirname, "..", "..", "client", "dist");
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
  }

  app.use((err, _req, res, _next) => {
    if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ message: "Ảnh vượt quá 5 MB." });
    if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: "Lỗi máy chủ, vui lòng thử lại." });
  });

  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`Máy chủ Chợ Sinh Viên chạy tại http://localhost:${port}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
