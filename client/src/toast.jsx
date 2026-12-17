// Thông báo nổi góc màn hình: thành công (xanh) hoặc lỗi (đỏ), tự ẩn sau vài giây
import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const show = useCallback((text, type = "ok") => {
    const id = Date.now() + Math.random();
    setItems((list) => [...list, { id, text, type }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts">
        {items.map((t) => <div key={t.id} className={`toast toast-${t.type}`}>{t.type === "ok" ? "✓ " : "⚠ "}{t.text}</div>)}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
