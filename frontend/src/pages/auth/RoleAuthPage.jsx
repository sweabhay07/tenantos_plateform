import React, { useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function RoleAuthPage({
  company,
  role = "admin",
  onBackToRoleHub,
  onExitToCompanyGate,
  onAuthenticated,
}) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [field, setField] = useState("Backend");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const companyName = company?.companyName || company?.name || "Workspace";
  const subdomain = company?.subdomain || company?.slug || "";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-tenant-subdomain": subdomain,
        },
        body: JSON.stringify({
          name: mode === "register" ? name.trim() : undefined,
          email: email.trim(),
          password,
          role,
          field: role === "employee" ? field : undefined,
          subdomain,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Authentication failed");

      if (data.token) sessionStorage.setItem("tenantos_token", data.token);
      if (data.user) sessionStorage.setItem("tenantos_user", JSON.stringify(data.user));
      sessionStorage.setItem("tenantos_tenant", subdomain);

      onAuthenticated?.({
        token: data.token,
        user: data.user,
        role,
        tenant: subdomain,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleRedExit() {
    sessionStorage.clear();
    onExitToCompanyGate?.();
  }

  return (
    <div className="min-h-screen w-full bg-black text-white px-6 py-8">
      <div className="w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRedExit}
              title="Exit workspace & require company re-login"
              className="w-3.5 h-3.5 rounded-full bg-red-500 hover:bg-red-400 transition"
            />
            <div>
              <h1 className="text-xl font-bold capitalize">
                {companyName} — {role} {mode === "login" ? "Login" : "Registration"}
              </h1>
              <p className="text-xs text-zinc-400">Tenant: {subdomain || "N/A"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToRoleHub}
            className="px-4 py-2 rounded-lg border border-zinc-700 bg-zinc-950 text-yellow-300 hover:bg-zinc-900 text-sm font-medium"
          >
            ← Back
          </button>
        </div>

        <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
          <div className="flex gap-2 mb-6">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                mode === "login"
                  ? "bg-yellow-400 text-black"
                  : "bg-zinc-900 text-zinc-300 border border-zinc-800"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                mode === "register"
                  ? "bg-yellow-400 text-black"
                  : "bg-zinc-900 text-zinc-300 border border-zinc-800"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <input
                type="text"
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg bg-black border border-zinc-800 px-4 py-3 text-sm focus:border-yellow-400 outline-none"
              />
            )}
            <input
              type="email"
              required
              placeholder="Work Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg bg-black border border-zinc-800 px-4 py-3 text-sm focus:border-yellow-400 outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-black border border-zinc-800 px-4 py-3 text-sm focus:border-yellow-400 outline-none"
            />
            {mode === "register" && role === "employee" && (
              <select
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="w-full rounded-lg bg-black border border-zinc-800 px-4 py-3 text-sm focus:border-yellow-400 outline-none"
              >
                {["AI", "ML", "Database", "Web Dev", "Backend", "System Design"].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            )}
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black font-semibold py-3 text-sm transition disabled:opacity-50"
            >
              {loading ? "Processing..." : mode === "login" ? "Login →" : "Register →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
