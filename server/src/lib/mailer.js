const nodemailer = require("nodemailer");

// Có cấu hình SMTP thì gửi thật; chưa cấu hình (chạy trên máy) thì in mã ra màn hình
let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function sendMail(to, subject, text) {
  if (!transporter) {
    console.log(`\n[EMAIL THỬ] Tới: ${to}\n  Tiêu đề: ${subject}\n  ${text}\n`);
    return;
  }
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
}

const mailDev = () => !transporter;
module.exports = { sendMail, mailDev };
