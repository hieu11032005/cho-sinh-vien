// F05 đăng tin, F06 sửa tin – biểu mẫu có cấu trúc, một màn hình
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, imageUrl, money } from "../api";
import { useAuth } from "../auth";
import { useToast } from "../toast";

const EMPTY = { title: "", description: "", price: "", category: "", condition: "", area: "" };
const TYPES = ["image/jpeg", "image/png", "image/webp"];

function check(f, needImage) {
  const v = {};
  const t = f.title.trim(), d = f.description.trim(), p = String(f.price).trim();
  if (needImage) v.image = "Vui lòng chọn một ảnh thật của món đồ.";
  if (!t) v.title = "Vui lòng nhập tiêu đề.";
  else if (t.length < 5) v.title = "Tiêu đề cần ít nhất 5 ký tự.";
  if (p === "") v.price = "Vui lòng nhập giá (nhập 0 nếu muốn tặng miễn phí).";
  else if (!/^\d+$/.test(p)) v.price = "Giá chỉ gồm chữ số, không có dấu chấm hay chữ.";
  else if (Number(p) > 100000000) v.price = "Giá tối đa 100.000.000 đồng; hãy kiểm tra lại số 0.";
  if (!f.area.trim()) v.area = "Vui lòng nhập khu vực giao dịch.";
  if (!f.category) v.category = "Vui lòng chọn danh mục.";
  if (!f.condition) v.condition = "Vui lòng chọn tình trạng đồ.";
  if (!d) v.description = "Vui lòng nhập mô tả.";
  else if (d.length < 10) v.description = `Mô tả cần ít nhất 10 ký tự (hiện có ${d.length}).`;
  return v;
}

export default function ListingForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [meta, setMeta] = useState({ categories: [], conditions: [] });
  const [f, setF] = useState({ ...EMPTY, area: user?.area || "" });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [errs, setErrs] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/listings/meta").then(setMeta).catch((e) => setError(e.message));
    if (id)
      api(`/listings/${id}`)
        .then(({ item }) => {
          if (!item.isOwner) return setError("Bạn chỉ được sửa tin của chính mình.");
          setF({ title: item.title, description: item.description, price: String(item.price), category: item.category, condition: item.condition, area: item.area });
          setPreview(imageUrl(item.image));
        })
        .catch((e) => setError(e.message));
  }, [id]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs({ ...errs, [k]: "" }); setError(""); };
  function pick(e) {
    const fl = e.target.files[0];
    if (!fl) return;
    if (!TYPES.includes(fl.type)) { e.target.value = ""; return setErrs({ ...errs, image: "Chỉ nhận ảnh JPG, PNG hoặc WEBP." }); }
    if (fl.size > 5 * 1024 * 1024) { e.target.value = ""; return setErrs({ ...errs, image: `Ảnh nặng ${(fl.size / 1048576).toFixed(1)} MB, vượt quá 5 MB.` }); }
    setErrs({ ...errs, image: "" });
    setFile(fl);
    setPreview(URL.createObjectURL(fl));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    const v = check(f, !id && !file);
    setErrs(v);
    if (Object.keys(v).length) return setError("Tin chưa đăng được: còn " + Object.keys(v).length + " mục cần sửa (đánh dấu đỏ).");
    const form = new FormData();
    Object.entries(f).forEach(([k, val]) => form.append(k, String(val).trim()));
    if (file) form.append("image", file);
    setBusy(true);
    try {
      const { item } = await api(id ? `/listings/${id}` : "/listings", { method: id ? "PUT" : "POST", form });
      toast(id ? "Đã lưu thay đổi." : "Đăng tin thành công! Tin sẽ hiển thị trong 30 ngày.");
      nav(`/tin/${item._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const E = (k) => errs[k] && <p className="field-error">{errs[k]}</p>;
  const cls = (k) => (errs[k] ? "invalid" : "");
  return (
    <form className="panel wide" onSubmit={submit} noValidate>
      <h1>{id ? "Sửa tin" : "Đăng tin mới"}</h1>
      <label>Ảnh món đồ (JPG, PNG, WEBP, tối đa 5 MB){id && " – bỏ trống nếu giữ ảnh cũ"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className={cls("image")} /></label>
      {E("image")}
      {preview && <img className="preview" src={preview} alt="Ảnh xem trước" />}
      <label>Tiêu đề <span className="count">{f.title.length}/100</span><input value={f.title} onChange={set("title")} maxLength={100} className={cls("title")} placeholder="Ví dụ: Quạt điện Senko còn tốt" /></label>
      {E("title")}
      <div className="two">
        <div>
          <label>Giá (đồng)<input inputMode="numeric" value={f.price} onChange={(e) => set("price")({ target: { value: e.target.value.replace(/[.\s,]/g, "") } })} className={cls("price")} placeholder="Ví dụ: 150000" /></label>
          {E("price") || (/^\d+$/.test(f.price) && <p className="muted hint">= {money(f.price)}</p>)}
        </div>
        <div>
          <label>Khu vực giao dịch<input value={f.area} onChange={set("area")} maxLength={80} className={cls("area")} placeholder="Ký túc xá, khu trọ…" /></label>
          {E("area")}
        </div>
      </div>
      <div className="two">
        <div>
          <label>Danh mục
            <select value={f.category} onChange={set("category")} className={cls("category")}>
              <option value="">Chọn danh mục</option>
              {meta.categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          {E("category")}
        </div>
        <div>
          <label>Tình trạng
            <select value={f.condition} onChange={set("condition")} className={cls("condition")}>
              <option value="">Chọn tình trạng</option>
              {meta.conditions.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          {E("condition")}
        </div>
      </div>
      <label>Mô tả (tình trạng thực tế, lý do bán…) <span className="count">{f.description.trim().length}/2000</span><textarea rows={5} maxLength={2000} value={f.description} onChange={set("description")} className={cls("description")} /></label>
      {E("description")}
      <p className="muted">Tin tự ẩn sau 30 ngày; bạn có thể đăng lại trong mục Tin của tôi.</p>
      {error && <p className="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Đang lưu…" : id ? "Lưu thay đổi" : "Đăng tin"}</button>
    </form>
  );
}
