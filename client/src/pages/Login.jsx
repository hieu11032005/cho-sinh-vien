// F03 đăng nhập
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, EMAIL_RE } from "../api";
import { useAuth } from "../auth";
import { useToast } from "../toast";
import PasswordInput from "../components/PasswordInput";

export default function Login() {
  const { signIn } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const from = useLocation().state?.from || "/";
  const [f, setF] = useState({ email: "", password: "" });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState([]);
  useEffect(() => { api("/listings/meta").then((m) => setDemo(m.demoAccounts || [])).catch(() => {}); }, []);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs({ ...errs, [k]: "" }); setError(""); };

  async function submit(e) {
    e.preventDefault();
    const email = f.email.trim();
    const v = {};
    if (!email) v.email = "Vui lòng nhập email.";
    else if (!EMAIL_RE.test(email)) v.email = "Email không đúng định dạng, ví dụ: ten@gmail.com.";
    if (!f.password) v.password = "Vui lòng nhập mật khẩu.";
    setErrs(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const d = await api("/auth/login", { method: "POST", body: { email, password: f.password } });
      signIn(d);
      toast(`Xin chào ${d.user.name}!`);
      nav(from);
    } catch (err) {
      if (err.data?.needVerify) {
        toast("Email chưa được xác nhận, hãy nhập mã vừa gửi.", "err");
        return nav(`/xac-nhan?email=${encodeURIComponent(err.data.email)}`, { state: { devNote: err.data.devNote } });
      }
      if (err.data?.field) setErrs({ [err.data.field]: err.message });
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h1>Đăng nhập</h1>
      <label>Email<input type="email" value={f.email} onChange={set("email")} className={errs.email ? "invalid" : ""} autoComplete="email" placeholder="ten@gmail.com" /></label>
      {errs.email && <p className="field-error">{errs.email}</p>}
      <label>Mật khẩu<PasswordInput value={f.password} onChange={set("password")} className={errs.password ? "invalid" : ""} autoComplete="current-password" /></label>
      {errs.password && <p className="field-error">{errs.password}</p>}
      {error && <p className="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
      <p className="muted">Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link></p>
      {demo.length > 0 && (
        <div className="note" style={{ marginTop: 14 }}>
          <strong>Tài khoản dùng thử</strong> (bấm để điền sẵn)
          {demo.map((a) => (
            <div key={a.email} style={{ marginTop: 6 }}>
              <button type="button" className="link" onClick={() => { setF({ email: a.email, password: a.password }); setErrs({}); setError(""); }}>{a.email} / {a.password}</button> <span className="meta">– {a.label}</span>
            </div>
          ))}
        </div>
      )}
    </form>
  );
}
