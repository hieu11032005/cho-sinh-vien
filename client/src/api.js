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
    const err = new Error(data.message || "Có lỗi xảy ra, vui lòng thử lại.");
    Object.assign(err, { status: res.status, data });
    throw err;
  }
  return data;
}

export const imageUrl = (src) => (src && src.startsWith("/") ? `${BASE}${src}` : src);

export const money = (n) => Number(n).toLocaleString("vi-VN") + " đ";

export const STATUS_LABEL = { dang_ban: "Đang bán", da_ban: "Đã bán", an: "Đã ẩn", bi_go: "Bị gỡ" };
