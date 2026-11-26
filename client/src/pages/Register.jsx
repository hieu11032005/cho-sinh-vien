// F01 đăng ký bằng email cá nhân
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Register() {
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (f.password !== f.confirm) return setError("Hai lần nhập mật khẩu không khớp.");
    setBusy(true);
    try {
      await api("/auth/register", { method: "POST", body: { name: f.name, email: f.email, password: f.password } });
      nav(`/xac-nhan?email=${encodeURIComponent(f.email.trim().toLowerCase())}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h1>Đăng ký</h1>
      <label>Họ tên<input value={f.name} onChange={set("name")} required /></label>
      <label>Email<input type="email" value={f.email} onChange={set("email")} required /></label>
      <label>Mật khẩu (ít nhất 8 ký tự)<input type="password" value={f.password} onChange={set("password")} required minLength={8} /></label>
      <label>Nhập lại mật khẩu<input type="password" value={f.confirm} onChange={set("confirm")} required /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Đang gửi mã…" : "Đăng ký"}</button>
      <p className="muted">Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link></p>
    </form>
  );
}
