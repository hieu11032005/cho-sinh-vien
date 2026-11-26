// F06, F07: quản lý tin của tôi – đổi trạng thái, gia hạn, sửa, xoá
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, imageUrl, money, STATUS_LABEL } from "../api";

export default function MyListings() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const load = () => api("/listings/mine").then((d) => setItems(d.items)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function act(id, body) {
    setError("");
    try {
      await api(`/listings/${id}/status`, { method: "PATCH", body });
      load();
    } catch (e) {
      setError(e.message);
    }
  }
  async function remove(id) {
    if (!confirm("Xoá vĩnh viễn tin này?")) return;
    try {
      await api(`/listings/${id}`, { method: "DELETE" });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!items) return <p className="muted">Đang tải…</p>;
  return (
    <>
      <h1>Tin của tôi</h1>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p className="muted">Bạn chưa đăng tin nào. <Link to="/dang-tin">Đăng tin đầu tiên</Link></p>}
      <div className="rows">
        {items.map((it) => (
          <div key={it._id} className="row">
            <img src={imageUrl(it.image)} alt="" />
            <div className="grow">
              <Link to={`/tin/${it._id}`} className="card-title">{it.title}</Link>
              <div>{money(it.price)}</div>
              <div className="meta">
                <span className={`badge status-${it.status}`}>{it.expired && it.status === "dang_ban" ? "Hết hạn" : STATUS_LABEL[it.status]}</span>{" "}
                Hết hạn hiển thị: {new Date(it.expiresAt).toLocaleDateString("vi-VN")}
              </div>
              {it.status === "bi_go" && <div className="error">Lý do gỡ: {it.removedReason}</div>}
            </div>
            {it.status !== "bi_go" && (
              <div className="actions">
                {it.status !== "da_ban" && <button className="btn btn-sm" onClick={() => act(it._id, { status: "da_ban" })}>Đã bán</button>}
                {it.status === "dang_ban" && !it.expired && <button className="btn btn-sm" onClick={() => act(it._id, { status: "an" })}>Ẩn</button>}
                {(it.status !== "dang_ban" || it.expired) && <button className="btn btn-sm" onClick={() => act(it._id, { status: "dang_ban", renew: true })}>Đăng lại 30 ngày</button>}
                <Link className="btn btn-sm" to={`/sua-tin/${it._id}`}>Sửa</Link>
                <button className="btn btn-sm danger" onClick={() => remove(it._id)}>Xoá</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
