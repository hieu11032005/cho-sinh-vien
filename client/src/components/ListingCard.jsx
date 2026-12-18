import { Link } from "react-router-dom";
import { imageUrl, money, onImgError, STATUS_LABEL } from "../api";

export default function ListingCard({ item, showStatus }) {
  return (
    <Link to={`/tin/${item._id}`} className="card">
      <div className="card-img">
        <img src={imageUrl(item.image)} alt={item.title} loading="lazy" onError={onImgError} />
        <span className="cond-tag">{item.condition}</span>
        {showStatus && <span className={`badge status-${item.status}`}>{item.expired && item.status === "dang_ban" ? "Hết hạn" : STATUS_LABEL[item.status]}</span>}
      </div>
      <div className="card-body">
        <div className="card-title">{item.title}</div>
        <div className="price">{money(item.price)}</div>
        <div className="meta">📍 {item.area}</div>
        <div className="card-foot">
          {item.seller?.studentVerified ? <span className="pill-verified">✓ Sinh viên</span> : <span className="meta">{item.seller?.name}</span>}
          <span className="meta">{new Date(item.createdAt).toLocaleDateString("vi-VN")}</span>
        </div>
      </div>
    </Link>
  );
}
