const fs = require("fs");
const B = (process.argv[2] || "http://localhost:4000") + "/api";
const map = { "Giáo trình": "giao-trinh", "Quạt": "quat", "Xe đạp": "xe-dap", "Nồi cơm": "noi-com" };
(async () => {
  const { token } = await (await fetch(B + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "mau@example.com", password: "matkhau123" }) })).json();
  const { items } = await (await fetch(B + "/listings/mine", { headers: { Authorization: "Bearer " + token } })).json();
  for (const it of items) {
    const key = Object.keys(map).find((k) => it.title.startsWith(k));
    const f = new FormData();
    f.append("image", new Blob([fs.readFileSync(`${__dirname}/${map[key]}.jpg`)], { type: "image/jpeg" }), "a.jpg");
    const r = await fetch(`${B}/listings/${it._id}`, { method: "PUT", headers: { Authorization: "Bearer " + token }, body: f });
    console.log(it.title, r.status);
  }
})();
