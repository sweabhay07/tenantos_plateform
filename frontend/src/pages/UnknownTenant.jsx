export default function UnknownTenant({ subdomain }) {
  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <span style={styles.badge}>404 - Unregistered Workspace</span>
        <h2 style={styles.title}>Workspace Not Found</h2>
        <p style={styles.subtitle}>
          The subdomain <strong>{subdomain}</strong> is not registered in TenantOS.
          Check your workspace URL or launch an active demo tenant below.
        </p>
        <div style={styles.links}>
          <a href="[http://company-a.localhost:5173](http://company-a.localhost:5173)" style={styles.link}>
            Open Company A Workspace
          </a>
          <a href="[http://company-b.localhost:5173](http://company-b.localhost:5173)" style={styles.link}>
            Open Company B Workspace
          </a>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
    fontFamily: "system-ui, -apple-system, sans-serif",
    padding: "16px",
  },
  card: {
    width: "100%",
    maxWidth: "420px",
    backgroundColor: "#ffffff",
    padding: "32px",
    borderRadius: "12px",
    boxShadow: "0 4px 20px rgba(15, 23, 42, 0.08)",
  },
  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "999px",
    backgroundColor: "#fee2e2",
    color: "#b91c1c",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "12px",
  },
  title: {
    margin: "0 0 8px",
    fontSize: "22px",
    color: "#0f172a",
  },
  subtitle: {
    margin: "0 0 20px",
    fontSize: "14px",
    lineHeight: 1.5,
    color: "#64748b",
  },
  links: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  link: {
    color: "#2563eb",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: 600,
  },
};
