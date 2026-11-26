import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export default function Layout() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand">Chợ Sinh Viên</Link>
          <nav className="nav">
            {user ? (
              <>
                <NavLink to="/dang-tin" className="btn btn-primary btn-sm">Đăng tin</NavLink>
                <NavLink to="/tin-cua-toi">Tin của tôi</NavLink>
                <NavLink to="/ho-so">{user.name.split(" ").pop()}</NavLink>
                {user.role === "admin" && <NavLink to="/quan-tri">Quản trị</NavLink>}
                <button className="link" onClick={() => { signOut(); nav("/"); }}>Đăng xuất</button>
              </>
            ) : (
              <>
                <NavLink to="/dang-nhap">Đăng nhập</NavLink>
                <NavLink to="/dang-ky" className="btn btn-primary btn-sm">Đăng ký</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="container main">
        <Outlet />
      </main>
      <footer className="footer container muted">Chợ Sinh Viên – nền tảng trao đổi đồ cũ dành cho sinh viên · Nhóm 16</footer>
    </>
  );
}
