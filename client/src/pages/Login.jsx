// F03 đăng nhập
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

export default function Login() {
  const { signIn } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      signIn(await api("/auth/login", { method: "POST", body: f }));
      nav("/");
    } catch (err) {
      if (err.data?.needVerify) return nav(`/xac-nhan?email=${encodeURIComponent(err.data.email)}`);
      setError(err.message);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h1>Đăng nhập</h1>
      <label>Email<input type="email" value={f.email} onChange={set("email")} required /></label>
      <label>Mật khẩu<input type="password" value={f.password} onChange={set("password")} required /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn btn-primary">Đăng nhập</button>
      <p className="muted">Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link></p>
    </form>
  );
}
