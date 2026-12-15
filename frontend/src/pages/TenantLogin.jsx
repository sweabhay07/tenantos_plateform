import { useEffect, useState } from "react";
import { getSubdomain } from "../utils/getSubdomain";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function TenantLogin() {
  const subdomain = getSubdomain();
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!subdomain) {
      setLoading(false);
      return;
    }

    fetch(`${API_BASE}/api/tenants/current`, {
      headers: {
        "x-tenant-subdomain": subdomain,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Tenant not found");
        setTenant(data.tenant || data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [subdomain]);

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Workspace login submitted for ${tenant?.name || subdomain} (${email})`);
  };

  if (!subdomain) {
    return (
      <div style={styles.wrapper}>
        <div style={styles.card}>
          <h1 style={styles.title}>TenantOS Platform</h1>
          <p style={styles.subtitle}>
            Open a workspace subdomain to sign in:
          </p>
          <div style={styles.links}>
            <a href="http://company-a.localhost:5173" style={styles.link}>
              company-a.localhost:5173
            </a>
            <a href="http://company-b.localhost:5173" style={styles.link}>
              company-b.localhost:5173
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
    return (
      <div style={styles.wrapper}>
        <div style={styles.card}>
          <h2 style={{ ...styles.title, color: "#dc2626" }}>Workspace Not Found</h2>
          <p style={styles.subtitle}>
            Subdomain <strong>{subdomain}</strong> is not registered in TenantOS.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <span style={styles.badge}>{tenant?.subdomain || subdomain}.tenantos.app</span>
        <h1 style={styles.title}>{tenant?.name || subdomain.toUpperCase()}</h1>
        <p style={styles.subtitle}>Sign in to your isolated tenant workspace</p>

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
          <button type="submit" style={styles.button}>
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
    backgroundColor: "#e0e7ff",
    color: "#3730a3",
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
    backgroundColor: "#2563eb",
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
