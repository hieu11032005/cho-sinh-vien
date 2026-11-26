// F09 chi tiết tin và thông tin người bán (liên hệ chỉ hiện khi đã đăng nhập)
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, imageUrl, money, STATUS_LABEL } from "../api";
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

  if (error) return <p className="error">{error}</p>;
  if (!item) return <p className="muted">Đang tải…</p>;
  const s = item.seller;

  return (
    <div className="detail">
      <img className="detail-img" src={imageUrl(item.image)} alt={item.title} />
      <div className="detail-info">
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
          <strong>{s.name}</strong> {s.studentVerified && <span className="verified">✓ Sinh viên đã xác thực{s.school?.name ? ` – ${s.school.name}` : ""}</span>}
          {user ? (
            <ul className="contact">
              <li>Email: <a href={`mailto:${s.email}`}>{s.email}</a></li>
              {s.phone && <li>Điện thoại: <a href={`tel:${s.phone}`}>{s.phone}</a></li>}
              {s.zalo && <li>Zalo: <a href={`https://zalo.me/${s.zalo}`} target="_blank" rel="noreferrer">{s.zalo}</a></li>}
            </ul>
          ) : (
            <p className="muted"><Link to="/dang-nhap">Đăng nhập</Link> để xem thông tin liên hệ người bán.</p>
          )}
        </div>
        {item.isOwner && (
          <button className="btn" onClick={() => nav(`/sua-tin/${item._id}`)}>Sửa tin</button>
        )}
      </div>
    </div>
  );
}
