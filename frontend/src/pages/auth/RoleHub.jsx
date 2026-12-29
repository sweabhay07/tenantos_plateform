import { useEffect, useState } from "react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

async function parseJsonSafe(res) {
  const ct = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!ct.includes("application/json")) {
    throw new Error(`HTTP ${res.status} HTML response from ${res.url}`);
  }
  return JSON.parse(text);
}

const ROLES = [
  {
    key: "Admin",
    title: "Admin",
    desc: "Activity Log, Team & Roles, All Tasks, Hours & Billing",
    color: "#facc15",
    bg: "linear-gradient(135deg, rgba(250,204,21,0.16), rgba(20,20,20,0.96))",
  },
  {
    key: "Manager",
    title: "Manager",
    desc: "Team Tasks, Assignment & Employee Work Report",
    color: "#38bdf8",
    bg: "linear-gradient(135deg, rgba(56,189,248,0.16), rgba(20,20,20,0.96))",
  },
  {
    key: "Viewer",
    title: "Employee",
    desc: "My Assigned Tasks & My Clock In / Out",
    color: "#34d399",
    bg: "linear-gradient(135deg, rgba(52,211,153,0.16), rgba(20,20,20,0.96))",
  },
];

function PasswordInput({ placeholder, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div style={s.passWrap}>
      <input
        style={s.passInput}
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
      />
      <button type="button" onClick={() => setShow((v) => !v)} style={s.eyeBtn}>
        {show ? "🙈" : "👁"}
      </button>
    </div>
  );
}

export default function RoleHub({ tenant, onBack, onAuthenticated }) {
  const [counts, setCounts] = useState({ Admin: 0, Manager: 0, Viewer: 0 });
  const [selectedRole, setSelectedRole] = useState(null);
  const [mode, setMode] = useState("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [captcha, setCaptcha] = useState({ id: "", code: "" });
  const [captchaInput, setCaptchaInput] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRoleStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/role-status`, {
        headers: { "x-tenant-subdomain": tenant.subdomain },
      });
      const d = await parseJsonSafe(res);
      if (res.ok && d.counts) setCounts(d.counts);
    } catch {}
  };

  const loadCaptcha = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/tenants/captcha`);
      const d = await parseJsonSafe(res);
      if (!res.ok) throw new Error(d.error || "Captcha fetch failed");
      setError("");
      setCaptcha({ id: d.captchaId, code: d.code });
    } catch (err) {
      setError(`Captcha load error: ${err.message}`);
    }
  };

  useEffect(() => {
    loadRoleStatus();
  }, [tenant.subdomain]);

  useEffect(() => {
    if (mode === "register") loadCaptcha();
  }, [mode, selectedRole]);

  const roleMeta = ROLES.find((r) => r.key === selectedRole);
  const accent = roleMeta?.color || tenant?.branding?.primaryColor || "#facc15";
  const adminAlreadyRegistered = counts.Admin > 0;
  const canRegister = selectedRole === "Admin" ? !adminAlreadyRegistered : true;

  const pickRole = (roleKey) => {
    setSelectedRole(roleKey);
    setError("");
    setNotice("");
    setMode(counts[roleKey] > 0 ? "login" : "register");
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-tenant-subdomain": tenant.subdomain },
          body: JSON.stringify({ email }),
        });
        const d = await parseJsonSafe(res);
        if (!res.ok) throw new Error(d.error || "Could not send reset code");
        setNotice(d.message);
        setMode("reset");
        return;
      }

      if (mode === "reset") {
        const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-tenant-subdomain": tenant.subdomain },
          body: JSON.stringify({ email, code: resetCode, newPassword }),
        });
        const d = await parseJsonSafe(res);
        if (!res.ok) throw new Error(d.error || "Could not reset password");
        setNotice(d.message);
        setResetCode("");
        setNewPassword("");
        setMode("login");
        return;
      }

      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name, email, password, role: selectedRole, captchaId: captcha.id, captchaInput }
          : { email, password, role: selectedRole };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-tenant-subdomain": tenant.subdomain,
        },
        body: JSON.stringify(payload),
      });
      const d = await parseJsonSafe(res);
      if (!res.ok) throw new Error(d.error || "Authentication failed");
      localStorage.setItem("tenantos_token", d.token);
      localStorage.setItem("tenantos_user", JSON.stringify(d.user));
      const resolvedTenant = d.tenant || tenant || { subdomain: (d.dbName || "").replace(/^tenant_/, ""), dbName: d.dbName };
      onAuthenticated({ token: d.token, user: d.user, tenant: resolvedTenant });
    } catch (err) {
      setError(err.message);
      if (mode === "register") {
        setCaptchaInput("");
        loadCaptcha();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.wrap}>
        <div style={s.head}>
          <div>
            <div style={s.db}>{tenant.dbName}</div>
            <h1 style={s.title}>{tenant.name} — Role Hub</h1>
          </div>
          <button onClick={onBack} style={s.backBtn}>← Change Company</button>
        </div>

        <div style={s.stack}>
          {ROLES.map((r) => {
            const active = selectedRole === r.key;
            const registeredCount = counts[r.key] || 0;
            return (
              <button
                key={r.key}
                onClick={() => pickRole(r.key)}
                style={{
                  ...s.box,
                  background: r.bg,
                  borderColor: active ? r.color : "rgba(255,255,255,0.12)",
                  boxShadow: active ? `0 0 0 1px ${r.color}, 0 10px 28px rgba(0,0,0,0.45)` : "none",
                }}
              >
                <div style={s.boxTop}>
                  <span style={{ ...s.boxTitle, color: r.color }}>{r.title}</span>
                  <span style={{ ...s.statusPill, borderColor: r.color, color: r.color }}>
                    {registeredCount > 0 ? `${registeredCount} Registered` : "Setup Required"}
                  </span>
                </div>
                <div style={s.boxDesc}>{r.desc}</div>
              </button>
            );
          })}
        </div>

        {selectedRole && (
          <div style={{ ...s.formCard, borderColor: accent }}>
            <div style={s.formHead}>
              <h2 style={{ ...s.h2, color: accent }}>
                {selectedRole === "Viewer" ? "Employee" : selectedRole}{" "}
                {mode === "register" ? "Registration" : mode === "forgot" ? "Forgot Password" : mode === "reset" ? "Set New Password" : "Login"}
              </h2>
              {(mode === "login" || mode === "register") && (
                <div style={s.switchRow}>
                  <button
                    type="button"
                    onClick={() => { setMode("login"); setError(""); }}
                    style={{ ...s.pill, ...(mode === "login" ? { backgroundColor: accent, color: "#000" } : {}) }}
                  >
                    Login
                  </button>
                  {canRegister && (
                    <button
                      type="button"
                      onClick={() => { setMode("register"); setError(""); }}
                      style={{ ...s.pill, ...(mode === "register" ? { backgroundColor: accent, color: "#000" } : {}) }}
                    >
                      Register
                    </button>
                  )}
                </div>
              )}
            </div>

            {notice && <div style={s.notice}>{notice}</div>}
            {error && <div style={s.error}>{error}</div>}

            <form onSubmit={handleAuth} style={s.form}>
              {mode === "register" && (
                <input style={s.input} placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
              )}

              <input style={s.input} type="email" placeholder="Work Email" value={email} onChange={(e) => setEmail(e.target.value)} required />

              {(mode === "login" || mode === "register") && (
                <PasswordInput placeholder="Password (min 6)" value={password} onChange={(e) => setPassword(e.target.value)} />
              )}

              {mode === "reset" && (
                <>
                  <input style={s.input} placeholder="6-digit Reset Code (from email)" value={resetCode} onChange={(e) => setResetCode(e.target.value)} required />
                  <PasswordInput placeholder="New Password (min 6)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                </>
              )}

              {mode === "register" && (
                <div style={s.captchaRow}>
                  <div style={{ ...s.captchaCode, color: accent }}>{captcha.code || "-----"}</div>
                  <button type="button" onClick={loadCaptcha} style={s.refreshBtn}>↻</button>
                  <input style={{ ...s.input, flex: 1 }} placeholder="Enter Captcha" value={captchaInput} onChange={(e) => setCaptchaInput(e.target.value)} required />
                </div>
              )}

              <button type="submit" disabled={loading} style={{ ...s.btn, backgroundColor: accent }}>
                {loading
                  ? "Please wait..."
                  : mode === "register"
                  ? "Register & Send Email →"
                  : mode === "forgot"
                  ? "Send Reset Code →"
                  : mode === "reset"
                  ? "Update Password →"
                  : "Login to Portal →"}
              </button>

              {mode === "login" && (
                <button type="button" onClick={() => { setMode("forgot"); setError(""); setNotice(""); }} style={s.linkBtn}>
                  Forgot Password?
                </button>
              )}
              {(mode === "forgot" || mode === "reset") && (
                <button type="button" onClick={() => { setMode("login"); setError(""); setNotice(""); }} style={s.linkBtn}>
                  ← Back to Login
                </button>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", backgroundColor: "#050505", color: "#fff", padding: 28, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" },
  wrap: { maxWidth: 680, margin: "0 auto" },
  head: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, gap: 12 },
  db: { fontSize: 12, color: "#71717a", fontFamily: "ui-monospace, monospace" },
  title: { margin: "4px 0 0", fontSize: 26, fontWeight: 700 },
  backBtn: { backgroundColor: "#141414", border: "1px solid #2e2e2e", color: "#fff", borderRadius: 8, padding: "9px 14px", cursor: "pointer", fontSize: 13 },
  stack: { display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 },
  box: { width: "100%", border: "1px solid #262626", borderRadius: 14, padding: "20px 22px", textAlign: "left", cursor: "pointer", transition: "all 0.2s ease" },
  boxTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  boxTitle: { fontSize: 20, fontWeight: 700 },
  statusPill: { fontSize: 11, fontWeight: 600, border: "1px solid", borderRadius: 999, padding: "3px 10px" },
  boxDesc: { fontSize: 13, color: "#d4d4d8" },
  formCard: { backgroundColor: "#0d0d0d", border: "1px solid #262626", borderRadius: 14, padding: 24 },
  formHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 10, flexWrap: "wrap" },
  h2: { margin: 0, fontSize: 19 },
  switchRow: { display: "flex", gap: 6 },
  pill: { backgroundColor: "#181818", border: "1px solid #2e2e2e", color: "#d4d4d8", borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  input: { backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 8, padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none" },
  passWrap: { display: "flex", alignItems: "center", backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 8, overflow: "hidden" },
  passInput: { flex: 1, background: "transparent", border: "none", padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none" },
  eyeBtn: { background: "transparent", border: "none", color: "#d4d4d8", padding: "0 12px", cursor: "pointer", fontSize: 15 },
  captchaRow: { display: "flex", gap: 8, alignItems: "center" },
  captchaCode: { backgroundColor: "#1a1a1a", border: "1px solid #3f3f46", borderRadius: 8, padding: "11px 14px", fontFamily: "ui-monospace, monospace", fontWeight: 700, letterSpacing: 3 },
  refreshBtn: { backgroundColor: "#161616", border: "1px solid #2e2e2e", color: "#fff", borderRadius: 8, padding: "11px 12px", cursor: "pointer" },
  error: { color: "#f87171", fontSize: 13, backgroundColor: "#1f1111", border: "1px solid #5c2222", borderRadius: 8, padding: "9px 12px", marginBottom: 12 },
  notice: { color: "#4ade80", fontSize: 13, backgroundColor: "#0d1f14", border: "1px solid #166534", borderRadius: 8, padding: "9px 12px", marginBottom: 12 },
  btn: { border: "none", borderRadius: 8, padding: "12px 16px", color: "#000", fontWeight: 700, fontSize: 14, cursor: "pointer" },
  linkBtn: { background: "transparent", border: "none", color: "#a1a1aa", fontSize: 13, cursor: "pointer", textAlign: "center", paddingTop: 4 },
};
