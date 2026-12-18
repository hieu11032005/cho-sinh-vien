// F13 trang quản trị: gỡ tin, khoá tài khoản, danh sách trường
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money, STATUS_LABEL } from "../api";
import { useToast } from "../toast";

export default function Admin() {
  const [tab, setTab] = useState("listings");
  const [stats, setStats] = useState(null);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [schools, setSchools] = useState([]);
  const [school, setSchool] = useState({ name: "", emailDomain: "" });
  const [error, setError] = useState("");
  const toast = useToast();

  const load = () => {
    api("/admin/stats").then(setStats).catch((e) => setError(e.message));
    api("/admin/listings").then((d) => setListings(d.items));
    api("/admin/users").then((d) => setUsers(d.items));
    api("/admin/schools").then((d) => setSchools(d.items));
  };
  useEffect(load, []);

  const run = (p, done) => p.then(() => { if (done) toast(done); load(); }).catch((e) => toast(e.message, "err"));
  const removeListing = (id) => {
    const reason = prompt("Lý do gỡ tin:", "Vi phạm quy định đăng tin");
    if (reason === null) return;
    if (!reason.trim()) return toast("Cần ghi lý do gỡ tin để người bán biết.", "err");
    run(api(`/admin/listings/${id}`, { method: "PATCH", body: { action: "remove", reason } }), "Đã gỡ tin khỏi trang chủ.");
  };

  return (
    <>
      <h1>Quản trị</h1>
      {stats && <div className="stat-row"><div className="stat"><b>{stats.users}</b>tài khoản</div><div className="stat"><b>{stats.listings}</b>tin đăng</div><div className="stat"><b>{stats.active}</b>tin đang hiển thị</div></div>}
      {error && <p className="error">{error}</p>}
      <div className="tabs">
        {[["listings", "Tin đăng"], ["users", "Tài khoản"], ["schools", "Trường"]].map(([k, v]) => (
          <button key={k} className={tab === k ? "btn btn-primary btn-sm" : "btn btn-sm"} onClick={() => setTab(k)}>{v}</button>
        ))}
      </div>

      {tab === "listings" && (
        <table className="table">
          <thead><tr><th>Tin</th><th>Người bán</th><th>Giá</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l._id}>
                <td><Link to={`/tin/${l._id}`}>{l.title}</Link></td>
                <td>{l.seller?.name}</td>
                <td>{money(l.price)}</td>
                <td>{STATUS_LABEL[l.status]}</td>
                <td>
                  {l.status === "bi_go"
                    ? <button className="btn btn-sm" onClick={() => run(api(`/admin/listings/${l._id}`, { method: "PATCH", body: { action: "restore" } }), "Đã khôi phục tin.")}>Khôi phục</button>
                    : <button className="btn btn-sm danger" onClick={() => removeListing(l._id)}>Gỡ</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "users" && (
        <table className="table">
          <thead><tr><th>Họ tên</th><th>Email</th><th>Sinh viên</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}{u.role === "admin" && " (quản trị)"}</td>
                <td>{u.email}</td>
                <td>{u.studentVerified ? "✓" : ""}</td>
                <td>{u.role !== "admin" && (
                  <button className={`btn btn-sm ${u.locked ? "" : "danger"}`} onClick={() => { if (!u.locked && !confirm(`Khoá tài khoản ${u.email}? Người này sẽ không đăng nhập được và các tin của họ bị ẩn.`)) return; run(api(`/admin/users/${u.id}`, { method: "PATCH", body: { locked: !u.locked } }), u.locked ? "Đã mở khoá tài khoản." : "Đã khoá tài khoản."); }}>
                    {u.locked ? "Mở khoá" : "Khoá"}
                  </button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "schools" && (
        <div className="panel wide">
          <p className="muted">Thêm trường mới bằng tên và đuôi email sinh viên; không cần sửa mã nguồn.</p>
          <ul>{schools.map((s) => (
            <li key={s._id}>{s.name} – @{s.emailDomain} <button className="link" onClick={() => run(api(`/admin/schools/${s._id}`, { method: "DELETE" }), "Đã ẩn trường.")}>Ẩn</button></li>
          ))}</ul>
          <form className="two" onSubmit={(e) => { e.preventDefault(); run(api("/admin/schools", { method: "POST", body: school }), "Đã thêm trường.").then(() => setSchool({ name: "", emailDomain: "" })); }}>
            <input placeholder="Tên trường" value={school.name} onChange={(e) => setSchool({ ...school, name: e.target.value })} required />
            <input placeholder="Đuôi email, ví dụ hvnh.edu.vn" value={school.emailDomain} onChange={(e) => setSchool({ ...school, emailDomain: e.target.value })} required />
            <button className="btn btn-primary">Thêm trường</button>
          </form>
        </div>
      )}
    </>
  );
}
