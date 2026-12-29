import { useEffect, useState } from "react";

const RAW_API = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");
const API_BASE = RAW_API;

const PRESET_COLORS = [
  "#facc15", "#eab308", "#f97316", "#ef4444", "#ec4899", "#d946ef",
  "#a855f7", "#6366f1", "#3b82f6", "#0ea5e9", "#06b6d4", "#14b8a6",
  "#10b981", "#22c55e", "#84cc16", "#f43f5e", "#64748b", "#e2e8f0",
];

async function parseJsonSafe(res) {
  const ct = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!ct.includes("application/json")) {
    throw new Error(
      `API returned HTML instead of JSON (HTTP ${res.status}) from ${res.url}. Check backend on ${API_BASE}.`
    );
  }
  return JSON.parse(text);
}

function PasswordField({ value, onChange, placeholder, required = true }) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={s.passWrap}>
      <input
        style={s.passInput}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        style={s.eyeBtn}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
      >
        {visible ? "🙈" : "👁"}
      </button>
    </div>
  );
}

export default function CompanyGate({ onCompanyReady }) {
  const [mode, setMode] = useState("register");
  const [companyName, setCompanyName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#facc15");

  const [captcha, setCaptcha] = useState({ id: "", code: "" });
  const [captchaInput, setCaptchaInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lockSeconds, setLockSeconds] = useState(0);

  const loadCaptcha = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/tenants/captcha`);
      const d = await parseJsonSafe(res);
      if (res.ok) setCaptcha({ id: d.captchaId, code: d.code });
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = setTimeout(() => setLockSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [lockSeconds]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Password aur Confirm Password match nahi kar rahe.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/tenants/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          password,
          confirmPassword,
          primaryColor,
          captchaId: captcha.id,
          captchaInput,
        }),
      });
      const d = await parseJsonSafe(res);
      if (!res.ok) throw new Error(d.error || "Registration failed");
      onCompanyReady(d.tenant);
    } catch (err) {
      setError(err.message);
      setCaptchaInput("");
      loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/tenants/verify-company`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, password }),
      });
      const d = await parseJsonSafe(res);
      if (res.status === 429 && d.waitSeconds) {
        setLockSeconds(d.waitSeconds);
      }
      if (!res.ok) throw new Error(d.error || "Company verification failed");
      onCompanyReady(d.tenant);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.topRow}>
          <span style={{ ...s.brand, color: primaryColor }}>● TenantOS</span>
          <div style={s.tabs}>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(""); }}
              style={{ ...s.tab, ...(mode === "register" ? { backgroundColor: primaryColor, color: "#000" } : {}) }}
            >
              Register Company
            </button>
            <button
              type="button"
              onClick={() => { setMode("login"); setError(""); }}
              style={{ ...s.tab, ...(mode === "login" ? { backgroundColor: primaryColor, color: "#000" } : {}) }}
            >
              Login
            </button>
          </div>
        </div>

        <h1 style={s.title}>{mode === "register" ? "Register Your Company" : "Company Login"}</h1>
        <p style={s.sub}>
          {mode === "register"
            ? "Dedicated MongoDB database ke saath naya workspace create karein."
            : "4 galat attempts ke baad 1 minute ka real lockout lagega."}
        </p>

        {lockSeconds > 0 && (
          <div style={s.lockBox}>Locked! {lockSeconds}s ke baad dubara try karein.</div>
        )}

        <form onSubmit={mode === "register" ? handleRegister : handleLogin} style={s.form}>
          <input
            style={s.input}
            placeholder="Company Name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            required
          />
          <PasswordField
            placeholder={mode === "register" ? "Create Company Password (min 6)" : "Company Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {mode === "register" && (
            <>
              <PasswordField
                placeholder="Match / Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <div style={s.colorBlock}>
                <div style={s.colorHeader}>
                  <span style={s.label}>Brand Color (Any HEX / Picker for 100+ Brands)</span>
                  <div style={s.pickerGroup}>
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      style={s.colorPicker}
                      title="Pick any color"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      style={s.hexInput}
                      maxLength={7}
                    />
                  </div>
                </div>
                <div style={s.colorRow}>
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPrimaryColor(c)}
                      style={{
                        ...s.swatch,
                        backgroundColor: c,
                        outline: primaryColor.toLowerCase() === c ? "2px solid #ffffff" : "none",
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={s.captchaRow}>
                <div style={{ ...s.captchaCode, color: primaryColor }}>{captcha.code || "-----"}</div>
                <button type="button" onClick={loadCaptcha} style={s.refreshBtn}>↻</button>
                <input
                  style={{ ...s.input, flex: 1 }}
                  placeholder="Enter Captcha"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          {error && <div style={s.error}>{error}</div>}
          <button
            type="submit"
            disabled={loading || lockSeconds > 0}
            style={{ ...s.btn, backgroundColor: primaryColor, opacity: loading || lockSeconds > 0 ? 0.6 : 1 }}
          >
            {loading ? "Please wait..." : mode === "register" ? "Register Company →" : "Verify Company →"}
          </button>
        </form>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", backgroundColor: "#000", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" },
  card: { width: "100%", maxWidth: 490, backgroundColor: "#0d0d0d", border: "1px solid #262626", borderRadius: 14, padding: 28 },
  topRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, gap: 10 },
  brand: { fontWeight: 700, fontSize: 15 },
  tabs: { display: "flex", backgroundColor: "#161616", padding: 3, borderRadius: 8, border: "1px solid #262626" },
  tab: { background: "transparent", border: "none", color: "#a1a1aa", padding: "6px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer" },
  title: { margin: "0 0 6px", fontSize: 23, fontWeight: 700 },
  sub: { margin: "0 0 18px", fontSize: 13, color: "#a1a1aa" },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  input: { backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 8, padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none" },
  passWrap: { display: "flex", alignItems: "center", backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 8, overflow: "hidden" },
  passInput: { flex: 1, background: "transparent", border: "none", padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none" },
  eyeBtn: { background: "transparent", border: "none", color: "#d4d4d8", padding: "0 12px", cursor: "pointer", fontSize: 15 },
  label: { fontSize: 12, color: "#a1a1aa" },
  colorBlock: { display: "flex", flexDirection: "column", gap: 10, backgroundColor: "#121212", border: "1px solid #242424", borderRadius: 10, padding: 12 },
  colorHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
  pickerGroup: { display: "flex", alignItems: "center", gap: 6 },
  colorPicker: { width: 32, height: 28, padding: 0, border: "none", background: "transparent", cursor: "pointer" },
  hexInput: { width: 82, backgroundColor: "#1a1a1a", border: "1px solid #333", borderRadius: 6, padding: "4px 8px", color: "#fff", fontSize: 12, fontFamily: "ui-monospace, monospace" },
  colorRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  swatch: { width: 22, height: 22, borderRadius: "50%", border: "none", cursor: "pointer" },
  captchaRow: { display: "flex", gap: 8, alignItems: "center" },
  captchaCode: { backgroundColor: "#1a1a1a", border: "1px solid #3f3f46", borderRadius: 8, padding: "11px 14px", fontFamily: "ui-monospace, monospace", fontWeight: 700, letterSpacing: 3 },
  refreshBtn: { backgroundColor: "#161616", border: "1px solid #2e2e2e", color: "#fff", borderRadius: 8, padding: "11px 12px", cursor: "pointer" },
  error: { color: "#f87171", fontSize: 13, backgroundColor: "#1f1111", border: "1px solid #5c2222", borderRadius: 8, padding: "9px 12px" },
  lockBox: { color: "#fbbf24", fontSize: 13, backgroundColor: "#1f190b", border: "1px solid #78550f", borderRadius: 8, padding: "10px 12px", marginBottom: 12 },
  btn: { border: "none", borderRadius: 8, padding: "12px 16px", color: "#000", fontWeight: 700, fontSize: 14, cursor: "pointer", marginTop: 4 },
};
