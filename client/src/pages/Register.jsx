// F01 đăng ký bằng email cá nhân
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, EMAIL_RE } from "../api";
import { useToast } from "../toast";
import PasswordInput from "../components/PasswordInput";

function check(f) {
  const v = {};
  const name = f.name.trim();
  if (!name) v.name = "Vui lòng nhập họ tên.";
  else if (name.length < 2 || name.length > 60) v.name = "Họ tên cần từ 2 đến 60 ký tự.";
  if (!f.email.trim()) v.email = "Vui lòng nhập email.";
  else if (!EMAIL_RE.test(f.email.trim())) v.email = "Email không đúng định dạng, ví dụ: ten@gmail.com.";
  if (!f.password) v.password = "Vui lòng nhập mật khẩu.";
  else if (f.password.length < 8) v.password = "Mật khẩu cần ít nhất 8 ký tự.";
  else if (/\s/.test(f.password)) v.password = "Mật khẩu không được chứa khoảng trắng.";
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) v.password = "Mật khẩu cần có cả chữ và số.";
  if (!f.confirm) v.confirm = "Vui lòng nhập lại mật khẩu.";
  else if (f.password !== f.confirm) v.confirm = "Hai lần nhập mật khẩu không khớp.";
  return v;
}

export default function Register() {
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs({ ...errs, [k]: "" }); setError(""); };
  const strong = f.password.length >= 8 && /[A-Za-z]/.test(f.password) && /\d/.test(f.password);

  async function submit(e) {
    e.preventDefault();
    const v = check(f);
    setErrs(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const email = f.email.trim().toLowerCase();
      const d = await api("/auth/register", { method: "POST", body: { name: f.name.trim(), email, password: f.password } });
      toast("Đã gửi mã xác nhận, hãy kiểm tra email.");
      nav(`/xac-nhan?email=${encodeURIComponent(email)}`, { state: { devNote: d.devNote } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const F = (k, label, input) => (
    <>
      <label>{label}{input}</label>
      {errs[k] && <p className="field-error">{errs[k]}</p>}
    </>
  );
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h1>Đăng ký</h1>
      {F("name", "Họ tên", <input value={f.name} onChange={set("name")} className={errs.name ? "invalid" : ""} placeholder="Nguyễn Văn A" />)}
      {F("email", "Email cá nhân", <input type="email" value={f.email} onChange={set("email")} className={errs.email ? "invalid" : ""} placeholder="ten@gmail.com" />)}
      {F("password", "Mật khẩu", <PasswordInput value={f.password} onChange={set("password")} className={errs.password ? "invalid" : ""} autoComplete="new-password" />)}
      {f.password && !errs.password && <p className={strong ? "ok hint" : "muted hint"}>{strong ? "✓ Mật khẩu hợp lệ" : "Ít nhất 8 ký tự, có cả chữ và số"}</p>}
      {F("confirm", "Nhập lại mật khẩu", <PasswordInput value={f.confirm} onChange={set("confirm")} className={errs.confirm ? "invalid" : ""} autoComplete="new-password" />)}
      {error && <p className="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Đang gửi mã…" : "Đăng ký"}</button>
      <p className="muted">Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link></p>
    </form>
  );
}
