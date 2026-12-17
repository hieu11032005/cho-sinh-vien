// F04 hồ sơ cá nhân và xác thực sinh viên (tùy chọn)
import { useEffect, useState } from "react";
import { api, EMAIL_RE, PHONE_RE } from "../api";
import { useToast } from "../toast";
import { useAuth } from "../auth";

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [errs, setErrs] = useState({});
  const [devNote, setDevNote] = useState("");
  const [f, setF] = useState({ name: "", phone: "", zalo: "", area: "", showContact: true });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState("");
  const [sErr, setSErr] = useState("");

  useEffect(() => {
    if (user) setF({ name: user.name, phone: user.phone, zalo: user.zalo, area: user.area, showContact: user.showContact });
  }, [user]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }); setErrs({ ...errs, [k]: "" }); setMsg(""); };
  const clean = (v) => String(v || "").replace(/[\s.\-]/g, "");

  async function save(e) {
    e.preventDefault();
    setMsg(""); setError("");
    const v = {};
    if (!f.name.trim()) v.name = "Họ tên không được để trống.";
    if (clean(f.phone) && !PHONE_RE.test(clean(f.phone))) v.phone = "Số điện thoại cần 10 số, bắt đầu bằng 0 (ví dụ 0912345678).";
    if (clean(f.zalo) && !PHONE_RE.test(clean(f.zalo))) v.zalo = "Số Zalo cần 10 số, bắt đầu bằng 0.";
    setErrs(v);
    if (Object.keys(v).length) return;
    try {
      setUser((await api("/auth/me", { method: "PUT", body: f })).user);
      setMsg("Đã lưu hồ sơ.");
      toast("Đã lưu hồ sơ.");
    } catch (err) {
      setError(err.message);
    }
  }
  async function requestCode(e) {
    e.preventDefault();
    setSErr("");
    if (!EMAIL_RE.test(studentEmail.trim())) return setSErr("Email trường không đúng định dạng, ví dụ: 24a4010000@hvnh.edu.vn.");
    try {
      const d = await api("/auth/student/request", { method: "POST", body: { studentEmail: studentEmail.trim() } });
      setSent(d.message);
      setDevNote(d.devNote || "");
    } catch (err) {
      setSErr(err.message);
    }
  }
  async function verify(e) {
    e.preventDefault();
    setSErr("");
    try {
      if (code.length !== 6) return setSErr("Mã xác thực gồm đúng 6 chữ số.");
      setUser((await api("/auth/student/verify", { method: "POST", body: { code } })).user);
      setSent("");
      toast("Xác thực sinh viên thành công!");
    } catch (err) {
      setSErr(err.message);
    }
  }

  return (
    <div className="stack">
      <form className="panel" onSubmit={save}>
        <h1>Hồ sơ của tôi</h1>
        <p className="muted">Email đăng nhập: {user.email}</p>
        <label>Họ tên<input value={f.name} onChange={set("name")} maxLength={60} className={errs.name ? "invalid" : ""} /></label>
        {errs.name && <p className="field-error">{errs.name}</p>}
        <label>Khu vực (ký túc xá, khu trọ…)<input value={f.area} onChange={set("area")} /></label>
        <label>Số điện thoại<input inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="0912345678" className={errs.phone ? "invalid" : ""} /></label>
        {errs.phone && <p className="field-error">{errs.phone}</p>}
        <label>Số Zalo<input inputMode="tel" value={f.zalo} onChange={set("zalo")} placeholder="0912345678" className={errs.zalo ? "invalid" : ""} /></label>
        {errs.zalo && <p className="field-error">{errs.zalo}</p>}
        <label className="check"><input type="checkbox" checked={f.showContact} onChange={set("showContact")} /> Cho người dùng đã đăng nhập xem số điện thoại và Zalo</label>
        <p className="muted">Thông tin liên hệ không bao giờ hiển thị cho người chưa đăng nhập.</p>
        {!f.phone && !f.zalo && <p className="note">Bạn chưa có số điện thoại hoặc Zalo: người mua chỉ liên hệ được qua email.</p>}
        {error && <p className="alert">{error}</p>}
        {msg && <p className="ok">{msg}</p>}
        <button className="btn btn-primary">Lưu</button>
      </form>

      <div className="panel">
        <h2>Xác thực sinh viên (không bắt buộc)</h2>
        {user.studentVerified ? (
          <p className="verified">✓ Tài khoản đã được xác thực là sinh viên{user.school?.name ? ` – ${user.school.name}` : ""}. Nhãn này được giữ cả khi bạn ra trường.</p>
        ) : !sent ? (
          <form onSubmit={requestCode}>
            <p className="muted">Nhập email sinh viên do trường cấp để nhận nhãn “Sinh viên đã xác thực”, giúp người mua tin tưởng hơn.</p>
            <label>Email trường<input type="email" value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)} required /></label>
            {sErr && <p className="error">{sErr}</p>}
            <button className="btn">Gửi mã tới email trường</button>
          </form>
        ) : (
          <form onSubmit={verify}>
            <p className="ok">{sent}</p>
            {devNote && <p className="note">{devNote}</p>}
            <label>Mã xác thực<input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required /></label>
            {sErr && <p className="error">{sErr}</p>}
            <button className="btn btn-primary">Xác thực</button>
          </form>
        )}
      </div>
    </div>
  );
}
