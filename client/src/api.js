// Gọi API máy chủ; tự gắn token đăng nhập
const BASE = import.meta.env.VITE_API_URL || "";

export function getToken() {
  return localStorage.getItem("csv_token");
}

export async function api(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: payload });
  } catch {
    throw new Error("Không kết nối được máy chủ. Hãy kiểm tra cửa sổ máy chủ (cửa sổ đen) còn đang mở, rồi tải lại trang.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status === 401 ? "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại." : res.status === 413 ? "Dữ liệu gửi lên quá lớn." : "Có lỗi xảy ra, vui lòng thử lại.";
    const err = new Error(data.message || fallback);
    Object.assign(err, { status: res.status, data });
    throw err;
  }
  return data;
}

export const imageUrl = (src) => (src && src.startsWith("/") ? `${BASE}${src}` : src);

export const money = (n) => (Number(n) === 0 ? "Tặng miễn phí" : Number(n).toLocaleString("vi-VN") + " đ");

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^(0|\+84)\d{9}$/;
// Ảnh hỏng thì hiện khung xám thay vì biểu tượng lỗi
export const onImgError = (e) => { e.currentTarget.onerror = null; e.currentTarget.src = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#eef2f0"/><text x="50%" y="50%" text-anchor="middle" fill="#8a9a92" font-family="Arial" font-size="22">Không tải được ảnh</text></svg>'); };

export const STATUS_LABEL = { dang_ban: "Đang bán", da_ban: "Đã bán", an: "Đã ẩn", bi_go: "Bị gỡ" };
