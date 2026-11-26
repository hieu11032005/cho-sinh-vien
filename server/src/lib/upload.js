const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;

const MAX_MB = 5;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp)$/.test(file.mimetype) ? cb(null, true) : cb(Object.assign(new Error("Chỉ nhận ảnh JPG, PNG hoặc WEBP."), { status: 400 })),
});

const useCloud = !!process.env.CLOUDINARY_URL; // dạng cloudinary://key:secret@cloud_name
const LOCAL_DIR = path.join(__dirname, "..", "..", "uploads");

// Lưu ảnh: lên Cloudinary khi triển khai, vào thư mục uploads khi chạy trên máy
async function saveImage(file) {
  if (useCloud) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "cho-sinh-vien", transformation: [{ width: 1200, height: 1200, crop: "limit", quality: "auto" }] },
          (err, res) => (err ? reject(err) : resolve(res))
        )
        .end(file.buffer);
    });
    return result.secure_url;
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  const ext = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" }[file.mimetype];
  const name = crypto.randomBytes(12).toString("hex") + ext;
  fs.writeFileSync(path.join(LOCAL_DIR, name), file.buffer);
  return `/uploads/${name}`;
}

module.exports = { upload, saveImage, LOCAL_DIR };
