import { useEffect, useState } from "react";
import { useTenant } from "../context/TenantContext";
import UnknownTenant from "./UnknownTenant";
import AdminPortal from "./admin/AdminPortal";
import ManagerPortal from "./manager/ManagerPortal";
import EmployeePortal from "./employee/EmployeePortal";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

function portalPathForRole(role) {
  if (role === "Admin") return "/admin";
  if (role === "Manager") return "/manager";
  return "/employee";
}

export default function TenantLogin() {
  const { subdomain, tenant, loading, error } = useTenant();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [loggedUser, setLoggedUser] = useState(() => {
    try {
      const token = localStorage.getItem("tenantos_token");
      const raw = localStorage.getItem("tenantos_user");
      return token && raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!loggedUser) return;
    const expected = portalPathForRole(loggedUser.role);
    if (window.location.pathname !== expected) {
      window.history.replaceState({}, "", expected);
    }
  }, [loggedUser]);

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("tenantos_token");
      if (token) {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: "POST",
          headers: {
            "x-tenant-subdomain": subdomain,
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {}
    localStorage.removeItem("tenantos_token");
    localStorage.removeItem("tenantos_user");
    window.history.replaceState({}, "", "/");
    setLoggedUser(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-tenant-subdomain": subdomain,
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Invalid email or password");
      }
      localStorage.setItem("tenantos_token", data.token);
      localStorage.setItem("tenantos_user", JSON.stringify(data.user));
      window.history.replaceState({}, "", portalPathForRole(data.user.role));
      setLoggedUser(data.user);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={s.page}>
        <p style={s.muted}>Resolving {subdomain}...</p>
      </div>
    );
  }

  if (error) return <UnknownTenant subdomain={subdomain} />;

  if (loggedUser) {
    const props = { tenant, subdomain, user: loggedUser, onLogout: handleLogout };
    if (loggedUser.role === "Admin") return <AdminPortal {...props} />;
    if (loggedUser.role === "Manager") return <ManagerPortal {...props} />;
    return <EmployeePortal {...props} />;
  }

  const color = tenant?.branding?.primaryColor || "#facc15";
  const tagline = tenant?.branding?.tagline || "Sign in to your isolated workspace";

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.meta}>
          <span style={s.host}>{tenant?.subdomain || subdomain}</span>
          <span style={s.dbBadge}>Isolated Workspace</span>
        </div>
        <h1 style={s.title}>{tenant?.name || subdomain.toUpperCase()}</h1>
        <p style={s.sub}>{tagline}</p>

        <form onSubmit={handleSubmit} style={s.form}>
          <input type="email" placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
          {authError && <p style={s.error}>{authError}</p>}
          <button type="submit" disabled={authLoading} style={{ ...s.btn, backgroundColor: color, opacity: authLoading ? 0.65 : 1 }}>
            {authLoading ? "Signing in..." : "Sign In →"}
          </button>
        </form>

        <div style={s.foot}>
          <a href="http://localhost:5173" style={s.link}>← Switch Workspace</a>
          <span style={s.dbBadge}>Role-Protected</span>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", backgroundColor: "#000000", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" },
  card: { width: "100%", maxWidth: 420, backgroundColor: "#0d0d0d", border: "1px solid #262626", borderRadius: 14, padding: 28 },
  meta: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  host: { fontSize: 12, color: "#a1a1aa" },
  dbBadge: { fontSize: 11, color: "#71717a", fontFamily: "ui-monospace, SFMono-Regular, monospace" },
  title: { margin: "0 0 6px", fontSize: 24, fontWeight: 700 },
  sub: { margin: "0 0 20px", fontSize: 13, color: "#a1a1aa" },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  input: { backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 8, padding: "12px 14px", color: "#ffffff", fontSize: 14, outline: "none" },
  error: { color: "#f87171", fontSize: 13, margin: 0 },
  btn: { marginTop: 4, padding: "12px 16px", borderRadius: 8, border: "none", color: "#000000", fontSize: 14, fontWeight: 700, cursor: "pointer" },
  foot: { marginTop: 20, paddingTop: 14, borderTop: "1px solid #262626", display: "flex", justifyContent: "space-between", alignItems: "center" },
  link: { color: "#d4d4d8", textDecoration: "none", fontSize: 12, fontWeight: 500 },
  muted: { color: "#a1a1aa", fontSize: 14 },
};
