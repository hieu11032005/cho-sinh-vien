const mongoose = require("mongoose");
const { normalize } = require("../lib/text");

const CATEGORIES = ["Giáo trình, sách", "Đồ điện, gia dụng", "Quần áo, giày dép", "Xe đạp, xe máy", "Đồ dùng phòng trọ", "Dụng cụ học tập", "Khác"];
const CONDITIONS = ["Mới", "Như mới", "Đã qua sử dụng", "Cũ, còn dùng tốt"];
const STATUSES = ["dang_ban", "da_ban", "an", "bi_go"]; // Đang bán, Đã bán, Ẩn, Bị quản trị viên gỡ
const LIFETIME_DAYS = 30;

const listingSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, enum: CATEGORIES },
    condition: { type: String, required: true, enum: CONDITIONS },
    area: { type: String, required: true, trim: true, maxlength: 80 },
    school: { type: mongoose.Schema.Types.ObjectId, ref: "School", default: null },
    image: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: "dang_ban", index: true },
    expiresAt: { type: Date, required: true, index: true },
    removedReason: { type: String, default: "" },
    searchText: { type: String, index: true }, // tiêu đề + mô tả đã bỏ dấu
  },
  { timestamps: true }
);

listingSchema.pre("validate", function () {
  if (!this.expiresAt) this.expiresAt = new Date(Date.now() + LIFETIME_DAYS * 86400000);
  this.searchText = normalize(`${this.title} ${this.description} ${this.area}`);
});

module.exports = mongoose.model("Listing", listingSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.CONDITIONS = CONDITIONS;
module.exports.STATUSES = STATUSES;
module.exports.LIFETIME_DAYS = LIFETIME_DAYS;
