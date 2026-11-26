// F02 xác nhận email bằng mã OTP
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const { signIn } = useAuth();
  const nav = useNavigate();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      signIn(await api("/auth/verify-email", { method: "POST", body: { email, code } }));
      nav("/ho-so");
    } catch (err) {
      setError(err.message);
    }
  }
  async function resend() {
    setError("");
    try {
      setMsg((await api("/auth/resend-otp", { method: "POST", body: { email } })).message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h1>Xác nhận email</h1>
      <p>Mã 6 số đã được gửi tới <strong>{email}</strong>. Mã có hiệu lực trong 10 phút.</p>
      <p className="muted">Không thấy email? Hãy kiểm tra cả thư mục Spam hoặc Quảng cáo.</p>
      <label>Mã xác nhận<input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required /></label>
      {error && <p className="error">{error}</p>}
      {msg && <p className="ok">{msg}</p>}
      <button className="btn btn-primary">Xác nhận</button>
      <button type="button" className="link" onClick={resend}>Gửi lại mã</button>
    </form>
  );
}
