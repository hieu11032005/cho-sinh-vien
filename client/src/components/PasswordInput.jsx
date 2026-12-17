// Ô mật khẩu có nút Hiện/Ẩn
import { useState } from "react";

export default function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input {...props} type={show ? "text" : "password"} />
      <button type="button" className="link pw-toggle" onClick={() => setShow(!show)}>{show ? "Ẩn" : "Hiện"}</button>
    </div>
  );
}
