const mongoose = require("mongoose");

// Danh sách trường: thêm trường mới chỉ cần thêm một bản ghi (yêu cầu khả năng mở rộng)
const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    emailDomain: { type: String, required: true, lowercase: true, trim: true, unique: true }, // ví dụ: hvnh.edu.vn
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("School", schoolSchema);
