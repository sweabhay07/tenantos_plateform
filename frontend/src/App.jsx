import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import TenantLogin from "./pages/TenantLogin";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TenantLogin />} />
        <Route path="/login" element={<TenantLogin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
