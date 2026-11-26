// F04 hồ sơ cá nhân và xác thực sinh viên (tùy chọn)
import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";

export default function Profile() {
  const { user, setUser } = useAuth();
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

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function save(e) {
    e.preventDefault();
    setMsg(""); setError("");
    try {
      setUser((await api("/auth/me", { method: "PUT", body: f })).user);
      setMsg("Đã lưu hồ sơ.");
    } catch (err) {
      setError(err.message);
    }
  }
  async function requestCode(e) {
    e.preventDefault();
    setSErr("");
    try {
      setSent((await api("/auth/student/request", { method: "POST", body: { studentEmail } })).message);
    } catch (err) {
      setSErr(err.message);
    }
  }
  async function verify(e) {
    e.preventDefault();
    setSErr("");
    try {
      setUser((await api("/auth/student/verify", { method: "POST", body: { code } })).user);
      setSent("");
    } catch (err) {
      setSErr(err.message);
    }
  }

  return (
    <div className="stack">
      <form className="panel" onSubmit={save}>
        <h1>Hồ sơ của tôi</h1>
        <p className="muted">Email đăng nhập: {user.email}</p>
        <label>Họ tên<input value={f.name} onChange={set("name")} required /></label>
        <label>Khu vực (ký túc xá, khu trọ…)<input value={f.area} onChange={set("area")} /></label>
        <label>Số điện thoại<input value={f.phone} onChange={set("phone")} /></label>
        <label>Số Zalo<input value={f.zalo} onChange={set("zalo")} /></label>
        <label className="check"><input type="checkbox" checked={f.showContact} onChange={set("showContact")} /> Cho người dùng đã đăng nhập xem số điện thoại và Zalo</label>
        <p className="muted">Thông tin liên hệ không bao giờ hiển thị cho người chưa đăng nhập.</p>
        {error && <p className="error">{error}</p>}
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
            <label>Mã xác thực<input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required /></label>
            {sErr && <p className="error">{sErr}</p>}
            <button className="btn btn-primary">Xác thực</button>
          </form>
        )}
      </div>
    </div>
  );
}
