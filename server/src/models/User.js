const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    emailVerified: { type: Boolean, default: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    locked: { type: Boolean, default: false },
    // Thông tin liên hệ: chỉ hiện cho người đã đăng nhập (NFR05)
    phone: { type: String, trim: true, default: "" },
    zalo: { type: String, trim: true, default: "" },
    showContact: { type: Boolean, default: true },
    area: { type: String, trim: true, default: "" },
    // Xác thực sinh viên (tùy chọn): xác thực một lần bằng email trường
    school: { type: mongoose.Schema.Types.ObjectId, ref: "School", default: null },
    studentVerified: { type: Boolean, default: false },
    studentEmail: { type: String, lowercase: true, trim: true, default: "" },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    locked: this.locked,
    phone: this.phone,
    zalo: this.zalo,
    showContact: this.showContact,
    area: this.area,
    school: this.school,
    studentVerified: this.studentVerified,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model("User", userSchema);
