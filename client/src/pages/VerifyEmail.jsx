// F02 xác nhận email bằng mã OTP
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { useToast } from "../toast";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const { signIn } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [devNote, setDevNote] = useState(useLocation().state?.devNote || "");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!email)
    return <div className="panel"><h1>Xác nhận email</h1><p className="alert">Thiếu địa chỉ email cần xác nhận.</p><Link to="/dang-ky">Quay lại đăng ký</Link></div>;

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (code.length !== 6) return setError("Mã xác nhận gồm đúng 6 chữ số.");
    setBusy(true);
    try {
      signIn(await api("/auth/verify-email", { method: "POST", body: { email, code } }));
      toast("Xác nhận email thành công. Hãy cập nhật số điện thoại, Zalo để người mua liên hệ.");
      nav("/ho-so");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    setError(""); setMsg("");
    try {
      const d = await api("/auth/resend-otp", { method: "POST", body: { email } });
      setMsg(d.message);
      if (d.devNote) setDevNote(d.devNote);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h1>Xác nhận email</h1>
      <p>Mã 6 số đã được gửi tới <strong>{email}</strong>. Mã có hiệu lực trong 10 phút.</p>
      {devNote ? <p className="note">{devNote}</p> : <p className="muted">Không thấy email? Hãy kiểm tra cả thư mục Spam hoặc Quảng cáo.</p>}
      <label>Mã xác nhận<input inputMode="numeric" maxLength={6} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setError(""); }} placeholder="6 chữ số" /></label>
      {error && <p className="alert">{error}</p>}
      {msg && <p className="ok">{msg}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Đang kiểm tra…" : "Xác nhận"}</button>
      <button type="button" className="link" onClick={resend}>Gửi lại mã</button>
    </form>
  );
}
