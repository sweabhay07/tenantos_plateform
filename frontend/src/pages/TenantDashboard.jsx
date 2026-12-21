export default function TenantDashboard({ tenant, subdomain, user, onLogout }) {
  const color = tenant?.branding?.primaryColor || "#facc15";
  const dbName = `tenant_${(tenant?.subdomain || subdomain).replace(/[^a-z0-9_]/gi, "_")}`;
  return (
    <div style={s.page}>
      <header style={s.header}>
        <div style={s.brand}><span style={{ ...s.dot, backgroundColor: color }} /><span style={s.logo}>TenantOS</span><span style={s.sep}>/</span><span style={s.ws}>{tenant?.name || subdomain.toUpperCase()}</span></div>
        <div style={s.right}><span style={s.email}>{user?.email}</span><button onClick={onLogout} style={s.logout}>Logout</button></div>
      </header>
      <main style={s.main}>
        <h1 style={s.title}>Workspace Overview</h1>
        <p style={s.sub}>Isolated to <strong>{dbName}</strong>.</p>
        <div style={s.grid}>
          <div style={s.card}><span style={s.label}>Tenant</span><strong style={s.val}>{tenant?.subdomain || subdomain}</strong></div>
          <div style={s.card}><span style={s.label}>Database</span><strong style={s.val}>{dbName}</strong></div>
          <div style={s.card}><span style={s.label}>Auth</span><strong style={{ ...s.val, color: "#34d399" }}>JWT Active</strong></div>
        </div>
      </main>
    </div>
  );
}
const s = {
  page: { minHeight: "100vh", background: "#14161a", color: "#f4f4f5", padding: "24px 32px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "20px", borderBottom: "1px solid rgba(255,255,255,0.08)", marginBottom: "36px", flexWrap: "wrap", gap: "12px" },
  brand: { display: "flex", alignItems: "center", gap: "10px" },
  dot: { width: "8px", height: "8px", borderRadius: "999px" },
  logo: { fontSize: "16px", fontWeight: 600, color: "#fafafa" },
  sep: { color: "#52525b" },
  ws: { fontSize: "15px", color: "#d4d4d8", fontWeight: 500 },
  right: { display: "flex", alignItems: "center", gap: "14px" },
  email: { fontSize: "13px", color: "#9ca3af" },
  logout: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "#fafafa", padding: "7px 14px", borderRadius: "8px", fontSize: "12.5px", cursor: "pointer" },
  main: { maxWidth: "900px", margin: "0 auto" },
  title: { margin: "0 0 8px", fontSize: "28px", fontWeight: 600, letterSpacing: "-0.02em" },
  sub: { margin: "0 0 28px", fontSize: "14px", color: "#9ca3af" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" },
  card: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "22px", display: "flex", flexDirection: "column", gap: "8px" },
  label: { fontSize: "12px", color: "#71717a", textTransform: "uppercase", letterSpacing: "0.06em" },
  val: { fontSize: "16px", color: "#fafafa", fontFamily: "ui-monospace, monospace" },
};
