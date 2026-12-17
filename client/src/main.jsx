import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { ToastProvider } from "./toast";
import { Link } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Detail from "./pages/Detail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import Profile from "./pages/Profile";
import MyListings from "./pages/MyListings";
import ListingForm from "./pages/ListingForm";
import Admin from "./pages/Admin";
import "./styles.css";

function Private({ children, admin }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <p className="muted">Đang tải…</p>;
  if (!user) return <Navigate to="/dang-nhap" replace state={{ from: loc.pathname }} />;
  if (admin && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ToastProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/tin/:id" element={<Detail />} />
            <Route path="/dang-nhap" element={<Login />} />
            <Route path="/dang-ky" element={<Register />} />
            <Route path="/xac-nhan" element={<VerifyEmail />} />
            <Route path="/ho-so" element={<Private><Profile /></Private>} />
            <Route path="/tin-cua-toi" element={<Private><MyListings /></Private>} />
            <Route path="/dang-tin" element={<Private><ListingForm /></Private>} />
            <Route path="/sua-tin/:id" element={<Private><ListingForm /></Private>} />
            <Route path="/quan-tri" element={<Private admin><Admin /></Private>} />
            <Route path="*" element={<div className="panel center"><h1>404</h1><p>Không tìm thấy trang bạn cần.</p><Link className="btn btn-primary" to="/">Về trang chủ</Link></div>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ToastProvider>
  </React.StrictMode>
);
