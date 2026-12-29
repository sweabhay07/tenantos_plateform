import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const COLOR_PRESETS = [
  "#facc15",
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f97316",
  "#ec4899",
];

function cleanSlug(value = "") {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/^-+/, "");
}

export default function WorkspaceLanding() {
  const [tab, setTab] = useState("register");
  const [companyName, setCompanyName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [slugStatus, setSlugStatus] = useState({ state: "idle", message: "" });
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#facc15");
  const [signinSlug, setSigninSlug] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (tab !== "register") return;
    if (!subdomain || subdomain.length < 2) {
      setSlugStatus({ state: "idle", message: "" });
      return;
    }

    const timer = setTimeout(async () => {
      setSlugStatus({ state: "checking", message: "Checking availability..." });
      try {
        const res = await fetch(`${API_BASE}/api/tenants/check/${subdomain}`);
        const raw = await res.text(); let data; try { data = JSON.parse(raw); } catch { throw new Error("Backend route not loaded — restart node src/server.js"); }
        if (data.available) {
          setSlugStatus({ state: "ok", message: "Available" });
        } else {
          setSlugStatus({ state: "taken", message: data.message || "Subdomain already taken" });
        }
      } catch {
        setSlugStatus({ state: "idle", message: "" });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [subdomain, tab]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/api/tenants/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          subdomain,
          primaryColor,
          accentColor: "#1f1f23",
          adminName,
          adminEmail,
          adminPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create workspace");

      window.location.href = `http://${data.tenant.subdomain}.localhost:5173`;
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInRedirect = (e) => {
    e.preventDefault();
    const target = cleanSlug(signinSlug).replace(/-+$/, "");
    if (!target || target.length < 2) {
      setError("Enter a valid workspace subdomain (min 2 characters)");
      return;
    }
    window.location.href = `http://${target}.localhost:5173`;
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.brandRow}>
          <span style={{ ...styles.brandDot, backgroundColor: primaryColor }} />
          <span style={styles.brandName}>TenantOS</span>
        </div>

        <div style={styles.toggleWrap}>
          <button
            type="button"
            onClick={() => { setTab("register"); setError(""); }}
            style={{
              ...styles.toggleBtn,
              backgroundColor: tab === "register" ? primaryColor : "transparent",
              color: tab === "register" ? "#000000" : "#a1a1aa",
            }}
          >
            Register Company
          </button>
          <button
            type="button"
            onClick={() => { setTab("signin"); setError(""); }}
            style={{
              ...styles.toggleBtn,
              backgroundColor: tab === "signin" ? primaryColor : "transparent",
              color: tab === "signin" ? "#000000" : "#a1a1aa",
            }}
          >
            Sign In
          </button>
        </div>

        <div style={styles.card}>
          {tab === "register" ? (
            <>
              <h1 style={styles.title}>Launch a Workspace</h1>
              <p style={styles.subtitle}>
                Provisions a dedicated MongoDB database &amp; Admin role.
              </p>

              <form onSubmit={handleRegister} style={styles.form}>
                <input
                  style={styles.input}
                  type="text"
                  placeholder="Company Name (e.g. ABC Technologies)"
                  value={companyName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCompanyName(val);
                    if (!subdomain) setSubdomain(cleanSlug(val.split(" ")[0] || ""));
                  }}
                  required
                />

                <div>
                  <input
                    style={styles.input}
                    type="text"
                    placeholder="Workspace Subdomain (e.g. abc)"
                    value={subdomain}
                    onChange={(e) => setSubdomain(cleanSlug(e.target.value))}
                    required
                  />
                  <div style={styles.helperRow}>
                    
                    {slugStatus.state !== "idle" && (
                      <span
                        style={{
                          fontSize: 12,
                          color:
                            slugStatus.state === "ok"
                              ? "#4ade80"
                              : slugStatus.state === "taken"
                              ? "#f87171"
                              : "#a1a1aa",
                        }}
                      >
                        {slugStatus.message}
                      </span>
                    )}
                  </div>
                </div>

                <input
                  style={styles.input}
                  type="text"
                  placeholder="Admin Full Name"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  required
                />

                <input
                  style={styles.input}
                  type="email"
                  placeholder="Admin Work Email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  required
                />

                <input
                  style={styles.input}
                  type="password"
                  placeholder="Admin Password (min 6 chars)"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  minLength={6}
                  required
                />

                <div style={styles.colorRow}>
                  <span style={styles.colorLabel}>Brand Color</span>
                  <div style={styles.swatches}>
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setPrimaryColor(c)}
                        style={{
                          ...styles.swatch,
                          backgroundColor: c,
                          outline: primaryColor === c ? "2px solid #ffffff" : "none",
                          outlineOffset: 2,
                        }}
                      />
                    ))}
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      style={styles.colorPicker}
                    />
                  </div>
                </div>

                {error && <p style={styles.error}>{error}</p>}

                <button
                  type="submit"
                  disabled={submitting || slugStatus.state === "taken"}
                  style={{
                    ...styles.submitBtn,
                    backgroundColor: primaryColor,
                    opacity: submitting || slugStatus.state === "taken" ? 0.6 : 1,
                  }}
                >
                  {submitting ? "Provisioning Database..." : "Create Isolated Workspace →"}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 style={styles.title}>Sign In to Workspace</h1>
              <p style={styles.subtitle}>
                Enter your company subdomain to open your isolated workspace.
              </p>

              <form onSubmit={handleSignInRedirect} style={styles.form}>
                <div>
                  <input
                    style={styles.input}
                    type="text"
                    placeholder="Workspace Subdomain (e.g. acme)"
                    value={signinSlug}
                    onChange={(e) => setSigninSlug(cleanSlug(e.target.value))}
                    required
                  />
                  <div style={styles.helperRow}>
                    
                  </div>
                </div>

                {error && <p style={styles.error}>{error}</p>}

                <button
                  type="submit"
                  style={{ ...styles.submitBtn, backgroundColor: primaryColor }}
                >
                  Continue to Workspace →
                </button>
              </form>
            </>
          )}
        </div>

        <p style={styles.footer}>
          Database-per-tenant · JWT Auth · Isolated Workspaces
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#000000",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px 16px",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  container: { width: "100%", maxWidth: 460 },
  brandRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 20,
  },
  brandDot: { width: 10, height: 10, borderRadius: "50%" },
  brandName: { fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" },
  toggleWrap: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 6,
    backgroundColor: "#111111",
    border: "1px solid #262626",
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    border: "none",
    borderRadius: 7,
    padding: "10px 12px",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
  },
  card: {
    backgroundColor: "#0d0d0d",
    border: "1px solid #262626",
    borderRadius: 14,
    padding: 28,
  },
  title: { margin: 0, fontSize: 22, fontWeight: 700 },
  subtitle: { margin: "6px 0 20px", fontSize: 13, color: "#a1a1aa" },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    backgroundColor: "#161616",
    border: "1px solid #2e2e2e",
    borderRadius: 8,
    padding: "12px 14px",
    color: "#ffffff",
    fontSize: 14,
    outline: "none",
  },
  helperRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
    flexWrap: "wrap",
  },
  urlPreview: { fontSize: 12, color: "#71717a" },
  colorRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#161616",
    border: "1px solid #2e2e2e",
    borderRadius: 8,
    padding: "10px 14px",
  },
  colorLabel: { fontSize: 13, color: "#d4d4d8" },
  swatches: { display: "flex", alignItems: "center", gap: 8 },
  swatch: {
    width: 20,
    height: 20,
    borderRadius: "50%",
    border: "none",
    cursor: "pointer",
    padding: 0,
  },
  colorPicker: {
    width: 24,
    height: 24,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    padding: 0,
  },
  error: { margin: 0, fontSize: 13, color: "#f87171" },
  submitBtn: {
    marginTop: 6,
    border: "none",
    borderRadius: 8,
    padding: "13px 16px",
    color: "#000000",
    fontWeight: 700,
    fontSize: 14,
    cursor: "pointer",
  },
  footer: {
    marginTop: 16,
    textAlign: "center",
    fontSize: 12,
    color: "#52525b",
  },
};
