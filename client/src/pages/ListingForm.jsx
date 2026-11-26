// F05 đăng tin, F06 sửa tin – biểu mẫu có cấu trúc, một màn hình
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, imageUrl } from "../api";
import { useAuth } from "../auth";

const EMPTY = { title: "", description: "", price: "", category: "", condition: "", area: "" };

export default function ListingForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [meta, setMeta] = useState({ categories: [], conditions: [] });
  const [f, setF] = useState({ ...EMPTY, area: user?.area || "" });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/listings/meta").then(setMeta);
    if (id)
      api(`/listings/${id}`).then(({ item }) => {
        setF({ title: item.title, description: item.description, price: item.price, category: item.category, condition: item.condition, area: item.area });
        setPreview(imageUrl(item.image));
      });
  }, [id]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  function pick(e) {
    const fl = e.target.files[0];
    if (!fl) return;
    if (fl.size > 5 * 1024 * 1024) return setError("Ảnh vượt quá 5 MB.");
    setError("");
    setFile(fl);
    setPreview(URL.createObjectURL(fl));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!id && !file) return setError("Vui lòng chọn một ảnh thật của món đồ.");
    const form = new FormData();
    Object.entries(f).forEach(([k, v]) => form.append(k, v));
    if (file) form.append("image", file);
    setBusy(true);
    try {
      const { item } = await api(id ? `/listings/${id}` : "/listings", { method: id ? "PUT" : "POST", form });
      nav(`/tin/${item._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel wide" onSubmit={submit}>
      <h1>{id ? "Sửa tin" : "Đăng tin mới"}</h1>
      <label>Ảnh món đồ (JPG, PNG, tối đa 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} /></label>
      {preview && <img className="preview" src={preview} alt="Ảnh xem trước" />}
      <label>Tiêu đề<input value={f.title} onChange={set("title")} maxLength={100} required placeholder="Ví dụ: Quạt điện Senko còn tốt" /></label>
      <div className="two">
        <label>Giá (đồng)<input type="number" min="0" step="1000" value={f.price} onChange={set("price")} required /></label>
        <label>Khu vực giao dịch<input value={f.area} onChange={set("area")} required placeholder="Ký túc xá, khu trọ…" /></label>
      </div>
      <div className="two">
        <label>Danh mục
          <select value={f.category} onChange={set("category")} required>
            <option value="">Chọn danh mục</option>
            {meta.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Tình trạng
          <select value={f.condition} onChange={set("condition")} required>
            <option value="">Chọn tình trạng</option>
            {meta.conditions.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <label>Mô tả (tình trạng thực tế, lý do bán…)<textarea rows={5} value={f.description} onChange={set("description")} required /></label>
      <p className="muted">Tin tự ẩn sau 30 ngày; bạn có thể đăng lại trong mục Tin của tôi.</p>
      {error && <p className="error">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Đang lưu…" : id ? "Lưu thay đổi" : "Đăng tin"}</button>
    </form>
  );
}
