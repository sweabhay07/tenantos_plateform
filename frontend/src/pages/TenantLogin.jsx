import { useState } from "react";
import { useTenant } from "../context/TenantContext";
import UnknownTenant from "./UnknownTenant";
import TenantDashboard from "./TenantDashboard";

export default function TenantLogin() {
  const { subdomain, tenant, loading, error } = useTenant();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [loggedUser, setLoggedUser] = useState(() => { try { return localStorage.getItem("tenantos_token") ? JSON.parse(localStorage.getItem("tenantos_user") || "null") : null; } catch { return null; } });
  const handleLogout = () => { localStorage.removeItem("tenantos_token"); localStorage.removeItem("tenantos_user"); setLoggedUser(null); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-tenant-subdomain": subdomain },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Invalid credentials");
      localStorage.setItem("tenantos_token", data.token);
      localStorage.setItem("tenantos_user", JSON.stringify(data.user || { email }));
      setLoggedUser(data.user || { email });
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  if (!subdomain) {
    const workspaces = [
      { id: "company-a", letter: "A", name: "Company A", url: "http://company-a.localhost:5173", host: "company-a.localhost:5173", db: "tenant_company_a", role: "Operations Suite", accent: "#60a5fa" },
      { id: "company-b", letter: "B", name: "Company B", url: "http://company-b.localhost:5173", host: "company-b.localhost:5173", db: "tenant_company_b", role: "Team Workspace", accent: "#34d399" },
    ];
    return (
      <div style={s.page}>
        <header style={s.header}><span className="brand-sheen" style={s.logo}>TenantOS</span></header>
        <main style={s.main}>
          <div style={s.hero}>
            <h1 style={s.title}>Select your workspace</h1>
            <p style={s.subtitle}>Choose a tenant subdomain to launch its isolated environment.</p>
          </div>
          <div style={s.grid}>
            {workspaces.map((ws) => (
              <a key={ws.id} href={ws.url} className="ws-card" style={s.card}>
                <div style={s.cardHead}>
                  <div style={{ ...s.monogram, color: ws.accent, borderColor: `${ws.accent}40`, background: `${ws.accent}14` }}>{ws.letter}</div>
                  <span style={s.role}>{ws.role}</span>
                </div>
                <h2 style={s.wsName}>{ws.name}</h2>
                <p style={s.db}>{ws.db}</p>
                <div style={s.cardFoot}><span style={s.host}>{ws.host}</span><span style={s.arrow}>→</span></div>
              </a>
            ))}
          </div>
        </main>
        <footer style={s.footer}>
          <span>Isolated MongoDB per tenant</span>
          <a href="http://unknown.localhost:5173" style={s.footLink}>Test 404 →</a>
        </footer>
      </div>
    );
  }

  if (loading) return <div style={s.authPage}><p style={s.muted}>Resolving {subdomain}...</p></div>;
  if (error) return <UnknownTenant subdomain={subdomain} />;
  if (loggedUser) return <TenantDashboard tenant={tenant} subdomain={subdomain} user={loggedUser} onLogout={handleLogout} />;
  const color = tenant?.branding?.primaryColor || "#e4e4e7";
  const tagline = tenant?.branding?.tagline || "Sign in to your isolated workspace";
  const dbName = `tenant_${(tenant?.subdomain || subdomain).replace(/[^a-z0-9_]/gi, "_")}`;

  return (
    <div style={s.authPage}>
      <header style={s.authHeader}><span className="brand-sheen" style={s.authLogo}>TenantOS</span></header>
      <div style={s.authBox}>
        <div style={s.authMeta}><span style={s.host}>{tenant?.subdomain || subdomain}.tenantos.app</span><span style={s.dbSmall}>{dbName}</span></div>
        <h1 style={s.authTitle}>{tenant?.name || subdomain.toUpperCase()}</h1>
        <p style={s.authSub}>{tagline}</p>
        <form onSubmit={handleSubmit} style={s.form}>
          <input type="email" placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={s.input} />
          {authError && <p style={{ color: "#f87171", fontSize: "13px", margin: 0 }}>{authError}</p>}
          {loggedUser && <p style={{ color: "#34d399", fontSize: "13px", margin: 0 }}>Signed in as {loggedUser.email} (JWT saved)</p>}
          <button type="submit" disabled={authLoading} style={{ ...s.btn, backgroundColor: color }}>{authLoading ? "Signing in..." : "Continue →"}</button>
        </form>
        <div style={s.authFoot}><a href="http://localhost:5173" style={s.footLink}>← Switch workspace</a><span style={s.dbSmall}>JWT • Isolated</span></div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", background: "#14161a", color: "#f4f4f5", display: "flex", flexDirection: "column", justifyContent: "center", gap: "36px", padding: "32px 24px" },
  header: { display: "flex", justifyContent: "center", paddingTop: "4px" },
  logo: { fontSize: "24px", fontWeight: 600, letterSpacing: "-0.03em" },
  main: { width: "100%", maxWidth: "760px", margin: "0 auto", padding: "0" },
  hero: { textAlign: "center", marginBottom: "28px" },
  title: { margin: "0 0 10px", fontSize: "clamp(28px, 4.5vw, 40px)", fontWeight: 600, letterSpacing: "-0.03em", color: "#fafafa" },
  subtitle: { margin: 0, fontSize: "15px", color: "#9ca3af", lineHeight: 1.5 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: "20px" },
  card: { display: "flex", flexDirection: "column", padding: "28px", borderRadius: "16px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)", backdropFilter: "blur(12px)", textDecoration: "none", color: "inherit" },
  cardHead: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" },
  monogram: { width: "38px", height: "38px", borderRadius: "10px", border: "1px solid", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: 600 },
  role: { fontSize: "12px", color: "#71717a", fontWeight: 500 },
  wsName: { margin: "0 0 4px", fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em", color: "#fafafa" },
  db: { margin: "0 0 24px", fontSize: "12.5px", color: "#71717a", fontFamily: "ui-monospace, SFMono-Regular, monospace" },
  cardFoot: { display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "16px", borderTop: "1px solid rgba(255,255,255,0.07)" },
  host: { fontSize: "12.5px", color: "#d4d4d8", fontWeight: 500 },
  arrow: { fontSize: "16px", color: "#a1a1aa" },
  footer: { maxWidth: "760px", width: "100%", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#71717a", paddingTop: "16px", borderTop: "1px solid rgba(255,255,255,0.06)" },
  footLink: { color: "#d4d4d8", textDecoration: "none", fontSize: "12px", fontWeight: 500 },
  authPage: { minHeight: "100vh", background: "#14161a", color: "#f4f4f5", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" },
  authHeader: { position: "fixed", top: "28px" },
  authLogo: { fontSize: "19px", fontWeight: 600, letterSpacing: "-0.03em" },
  authBox: { width: "100%", maxWidth: "400px", background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(14px)", borderRadius: "16px", padding: "32px" },
  authMeta: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" },
  dbSmall: { fontSize: "11px", color: "#71717a", fontFamily: "ui-monospace, SFMono-Regular, monospace" },
  authTitle: { margin: "0 0 6px", fontSize: "24px", fontWeight: 600, letterSpacing: "-0.02em", color: "#fafafa" },
  authSub: { margin: "0 0 24px", fontSize: "14px", color: "#9ca3af" },
  form: { display: "flex", flexDirection: "column", gap: "12px" },
  input: { background: "rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", padding: "12px 14px", color: "#fafafa", fontSize: "14px" },
  btn: { marginTop: "6px", padding: "12px", borderRadius: "10px", border: "none", color: "#ffffff", fontSize: "14px", fontWeight: 600, cursor: "pointer" },
  authFoot: { marginTop: "22px", paddingTop: "16px", borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center" },
  muted: { fontSize: "14px", color: "#9ca3af" },
};
