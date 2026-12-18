// F09 chi tiết tin và thông tin người bán (liên hệ chỉ hiện khi đã đăng nhập)
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, imageUrl, money, onImgError, STATUS_LABEL } from "../api";
import { useAuth } from "../auth";

export default function Detail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [item, setItem] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/listings/${id}`).then((d) => setItem(d.item)).catch((e) => setError(e.message));
  }, [id, user]);

  if (error) return <div className="panel center"><p className="alert">{error}</p><Link className="btn" to="/">Về trang chủ</Link></div>;
  if (!item) return <p className="muted">Đang tải…</p>;
  const s = item.seller;

  return (
    <>
    <button className="link back" onClick={() => (window.history.length > 1 ? nav(-1) : nav("/"))}>‹ Quay lại</button>
    <div className="detail">
      <img className="detail-img" src={imageUrl(item.image)} alt={item.title} onError={onImgError} />
      <div className="detail-info">
        {item.status === "da_ban" && <p className="note">Món đồ này đã được bán.</p>}
        {item.status !== "dang_ban" && <span className={`badge status-${item.status}`}>{STATUS_LABEL[item.status]}</span>}
        <h1>{item.title}</h1>
        <div className="price big">{money(item.price)}</div>
        <table className="facts">
          <tbody>
            <tr><td>Danh mục</td><td>{item.category}</td></tr>
            <tr><td>Tình trạng</td><td>{item.condition}</td></tr>
            <tr><td>Khu vực</td><td>{item.area}</td></tr>
            <tr><td>Ngày đăng</td><td>{new Date(item.createdAt).toLocaleDateString("vi-VN")}</td></tr>
          </tbody>
        </table>
        <p className="desc">{item.description}</p>

        <div className="seller">
          <div className="seller-head"><span className="avatar">{(s.name || "?").trim().split(" ").pop()[0].toUpperCase()}</span><div><strong>{s.name}</strong><div>{s.studentVerified ? <span className="pill-verified">✓ Sinh viên đã xác thực{s.school?.name ? ` – ${s.school.name}` : ""}</span> : <span className="meta">Chưa xác thực sinh viên</span>}</div></div></div>
          {user ? (
            <ul className="contact">
              {s.phone && <li><a className="btn btn-primary" href={`tel:${s.phone}`}>📞 Gọi {s.phone}</a></li>}
              {s.zalo && <li><a className="btn" href={`https://zalo.me/${s.zalo}`} target="_blank" rel="noreferrer">💬 Nhắn Zalo {s.zalo}</a></li>}
              <li><a className="btn" href={`mailto:${s.email}`}>✉️ {s.email}</a></li>
              {!s.phone && !s.zalo && !item.isOwner && <li className="muted">Người bán chưa công khai số điện thoại/Zalo, hãy liên hệ qua email.</li>}
            </ul>
          ) : (
            <p className="note" style={{ marginTop: 12 }}>🔒 <Link to="/dang-nhap">Đăng nhập</Link> để xem số điện thoại, Zalo của người bán.</p>
          )}
        </div>
        {item.isOwner && (
          <button className="btn" onClick={() => nav(`/sua-tin/${item._id}`)}>Sửa tin</button>
        )}
      </div>
    </div>
    </>
  );
}
