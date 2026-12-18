// F08 trang chủ, F10 tìm kiếm, F11 lọc, F12 sắp xếp và phân trang
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import ListingCard from "../components/ListingCard";

const ICON = { "Giáo trình, sách": "📚", "Đồ điện, gia dụng": "🔌", "Quần áo, giày dép": "👕", "Xe đạp, xe máy": "🚲", "Đồ dùng phòng trọ": "🛏️", "Dụng cụ học tập": "🎒", "Khác": "📦" };

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState({ categories: [] });
  const [schools, setSchools] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(Object.fromEntries(params));

  useEffect(() => {
    api("/listings/meta").then(setMeta).catch(() => {});
    api("/admin/schools").then((d) => setSchools(d.items)).catch(() => {});
  }, []);

  useEffect(() => {
    setData(null);
    setError("");
    api(`/listings?${params.toString()}`).then(setData).catch((e) => setError(e.message));
  }, [params]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const apply = (e, extra = {}) => {
    e && e.preventDefault();
    const lo = form.minPrice, hi = form.maxPrice;
    if ((lo && Number(lo) < 0) || (hi && Number(hi) < 0)) return setError("Giá không được âm.");
    if (lo && hi && Number(lo) > Number(hi)) return setError("\"Giá từ\" đang lớn hơn \"Giá đến\", hãy kiểm tra lại.");
    setError("");
    const next = Object.fromEntries(Object.entries({ ...form, ...extra }).filter(([, v]) => v));
    setParams(next);
  };
  const goPage = (p) => setParams({ ...Object.fromEntries(params), page: String(p) });

  return (
    <>
      <section className="hero">
        <h1>Đồ cũ sinh viên – rẻ, gần, tin cậy</h1>
        <p>Mua bán giáo trình, đồ điện, xe đạp, đồ phòng trọ ngay quanh ký túc xá. Gõ không dấu cũng tìm được.</p>
        <form className="search" onSubmit={apply}>
          <input className="grow" placeholder="Bạn cần tìm gì? Ví dụ: giao trinh, quat, xe dap…" value={form.keyword || ""} onChange={set("keyword")} />
          <button className="btn btn-primary">🔍 Tìm</button>
        </form>
        <div className="hero-stats"><span>✓ Người bán xác thực bằng email trường</span><span>🔒 Ẩn số điện thoại với người lạ</span><span>⏱ Tin tự ẩn sau 30 ngày</span></div>
      </section>
      <div className="chips">
        <button type="button" className={`chip ${!params.get("category") ? "on" : ""}`} onClick={() => { const f = { ...form, category: "" }; setForm(f); apply(null, { category: "" }); }}>✨ Tất cả</button>
        {meta.categories.map((c) => (
          <button type="button" key={c} className={`chip ${params.get("category") === c ? "on" : ""}`} onClick={() => { setForm({ ...form, category: c }); apply(null, { category: c }); }}>{ICON[c] || "📦"} {c}</button>
        ))}
      </div>
      <form className="filters" onSubmit={apply}>
        <select value={form.category || ""} onChange={set("category")}>
          <option value="">Mọi danh mục</option>
          {meta.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="number" min="0" placeholder="Giá từ" value={form.minPrice || ""} onChange={set("minPrice")} />
        <input type="number" min="0" placeholder="Giá đến" value={form.maxPrice || ""} onChange={set("maxPrice")} />
        <input placeholder="Khu vực" value={form.area || ""} onChange={set("area")} />
        {schools.length > 1 && (
          <select value={form.school || ""} onChange={set("school")}>
            <option value="">Mọi trường</option>
            {schools.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        )}
        <select value={form.sort || "newest"} onChange={set("sort")}>
          <option value="newest">Mới nhất</option>
          <option value="price_asc">Giá thấp đến cao</option>
          <option value="price_desc">Giá cao đến thấp</option>
        </select>
        <button className="btn">Lọc</button>
        <button type="button" className="link" onClick={() => { setForm({}); setParams({}); }}>Xoá lọc</button>
      </form>

      {error && <p className="alert">{error}</p>}
      {!data ? (
        error ? null : <div className="grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton" />)}</div>
      ) : data.items.length === 0 ? (
        error ? null : <div className="empty"><div className="big-icon">🔎</div><p>Không tìm thấy tin nào phù hợp.</p><p className="muted">Thử bỏ bớt bộ lọc, hoặc gõ từ khoá ngắn hơn (ví dụ “quat” thay cho “quạt điện Senko”).</p></div>
      ) : (
        <>
          <div className="result-bar"><strong>{data.total} tin đang bán{params.get("keyword") ? ` cho “${params.get("keyword")}”` : ""}</strong></div>
          <div className="grid">{data.items.map((it) => <ListingCard key={it._id} item={it} />)}</div>
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn" disabled={data.page <= 1} onClick={() => goPage(data.page - 1)}>‹ Trước</button>
              <span>Trang {data.page}/{data.pages}</span>
              <button className="btn" disabled={data.page >= data.pages} onClick={() => goPage(data.page + 1)}>Sau ›</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
