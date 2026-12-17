import { Link } from "react-router-dom";
import { imageUrl, money, onImgError, STATUS_LABEL } from "../api";

export default function ListingCard({ item, showStatus }) {
  return (
    <Link to={`/tin/${item._id}`} className="card">
      <div className="card-img">
        <img src={imageUrl(item.image)} alt={item.title} loading="lazy" onError={onImgError} />
        {showStatus && <span className={`badge status-${item.status}`}>{item.expired && item.status === "dang_ban" ? "Hết hạn" : STATUS_LABEL[item.status]}</span>}
      </div>
      <div className="card-body">
        <div className="card-title">{item.title}</div>
        <div className="price">{money(item.price)}</div>
        <div className="meta">{item.condition} · {item.area}</div>
        <div className="meta">
          {item.seller?.studentVerified && <span className="verified">✓ Sinh viên</span>} {new Date(item.createdAt).toLocaleDateString("vi-VN")}
        </div>
      </div>
    </Link>
  );
}
