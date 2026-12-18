import { useState } from "react";
import { useTenant } from "../context/TenantContext";
import UnknownTenant from "./UnknownTenant";

export default function TenantLogin() {
  const { subdomain, tenant, loading, error } = useTenant();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Workspace login submitted for ${tenant?.name || subdomain} (${email})`);
  };

  if (!subdomain) {
    return (
      <div style={styles.wrapper}>
        <div style={styles.card}>
          <h1 style={styles.title}>TenantOS Platform</h1>
          <p style={styles.subtitle}>Open a workspace subdomain to sign in:</p>
          <div style={styles.links}>
            <a href="http://company-a.localhost:5173" style={styles.link}>
              company-a.localhost:5173 (Blue Theme)
            </a>
            <a href="http://company-b.localhost:5173" style={styles.link}>
              company-b.localhost:5173 (Green Theme)
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={styles.wrapper}>
        <p>Resolving workspace <strong>{subdomain}</strong>...</p>
      </div>
    );
  }

  if (error) {
    return <UnknownTenant subdomain={subdomain} />;
  }

  const primaryColor = tenant?.branding?.primaryColor || "var(--tenant-primary, #2563eb)";
  const accentColor = tenant?.branding?.accentColor || "var(--tenant-accent, #e0e7ff)";
  const tagline = tenant?.branding?.tagline || "Sign in to your isolated tenant workspace";

  return (
    <div style={styles.wrapper}>
      <div style={{ ...styles.card, borderTop: `4px solid ${primaryColor}` }}>
        <span
          style={{
            ...styles.badge,
            backgroundColor: accentColor,
            color: primaryColor,
          }}
        >
          {tenant?.subdomain || subdomain}.tenantos.app
        </span>
        <h1 style={styles.title}>{tenant?.name || subdomain.toUpperCase()}</h1>
        <p style={styles.subtitle}>{tagline}</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            type="email"
            placeholder="Work email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={styles.input}
          />
          <button type="submit" style={{ ...styles.button, backgroundColor: primaryColor }}>
            Continue to Workspace
          </button>
        </form>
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
    maxWidth: "400px",
    backgroundColor: "#ffffff",
    padding: "32px",
    borderRadius: "12px",
    boxShadow: "0 4px 20px rgba(15, 23, 42, 0.08)",
  },
  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "12px",
  },
  title: {
    margin: "0 0 8px",
    fontSize: "24px",
    color: "#0f172a",
  },
  subtitle: {
    margin: "0 0 20px",
    fontSize: "14px",
    color: "#64748b",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  input: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
  },
  button: {
    padding: "11px",
    borderRadius: "8px",
    border: "none",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  links: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  link: {
    color: "#2563eb",
    textDecoration: "none",
    fontWeight: 500,
  },
};
