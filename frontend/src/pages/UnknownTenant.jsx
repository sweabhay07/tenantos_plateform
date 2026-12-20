export default function UnknownTenant({ subdomain }) {
  return (
    <div style={styles.page} className="workspace-grid-bg">
      <div style={styles.card} className="animate-center">
        <div style={styles.code}>404 • TENANT NOT FOUND</div>
        <h1 style={styles.title}>Workspace unavailable</h1>
        <p style={styles.desc}>
          Subdomain <code style={styles.inlineCode}>{subdomain}</code> is not registered on TenantOS.
        </p>
        <div style={styles.actions}>
          <a href="http://localhost:5173" style={styles.primaryLink}>
            ← Back to workspaces
          </a>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "radial-gradient(circle at 50% 0%, #2a2f3a 0%, #191c22 45%, #111318 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
  },
  card: {
    width: "100%",
    maxWidth: "430px",
    backgroundColor: "rgba(28, 31, 38, 0.8)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255, 255, 255, 0.09)",
    borderRadius: "18px",
    padding: "36px",
    boxShadow: "0 24px 60px rgba(0, 0, 0, 0.4)",
  },
  code: { fontSize: "11px", color: "#d6c196", letterSpacing: "0.14em", fontFamily: "ui-monospace, monospace", marginBottom: "14px" },
  title: { margin: "0 0 10px", fontSize: "26px", fontWeight: 600, color: "#f5f5f4" },
  desc: { margin: "0 0 26px", fontSize: "14px", color: "#a1a8b5", lineHeight: 1.65 },
  inlineCode: { color: "#f5f5f4", backgroundColor: "rgba(255,255,255,0.08)", padding: "2px 7px", borderRadius: "6px", fontFamily: "ui-monospace, monospace" },
  actions: { paddingTop: "18px", borderTop: "1px solid rgba(255,255,255,0.08)" },
  primaryLink: { color: "#d6c196", textDecoration: "none", fontSize: "13px", fontWeight: 500 },
};
