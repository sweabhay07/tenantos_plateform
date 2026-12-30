import React, { useEffect, useMemo, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";
const FIELDS = ["AI", "ML", "Database", "Web Dev", "Backend", "System Design"];

const NAV_ITEMS = [
  { key: "report", label: "Employees & Work Report" },
  { key: "hours", label: "All Work Hours" },
  { key: "teams", label: "Team & Roles" },
  { key: "recruitment", label: "Recruitment" },
  { key: "billing", label: "Billing & Payments" },
];

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function AdminPortal({ company, user, onLogout, onSwitchWorkspace }) {
  const [tab, setTab] = useState("report");
  const [selectedField, setSelectedField] = useState("AI");
  const [fieldSearch, setFieldSearch] = useState("");
  const [overview, setOverview] = useState({
    company: null,
    managers: [],
    employees: [],
    sections: {
      team_and_roles: { teams: [] },
      recruitment: { openRoles: [] },
      billing_payments: { history: [], monthlyAmount: 2499 },
    },
  });
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Payment draft (populated by Pay button or subscription)
  const [paymentDraft, setPaymentDraft] = useState({
    recipientType: "subscription",
    recipientName: company?.companyName || "Workspace Subscription",
    recipientEmail: "",
    amountInInr: 2499,
  });

  // Recruitment form
  const [jobTitle, setJobTitle] = useState("");
  const [jobField, setJobField] = useState("Backend");
  const [jobOpenings, setJobOpenings] = useState(1);

  // Team & Roles form
  const [projectName, setProjectName] = useState("");
  const [teamLead, setTeamLead] = useState("");
  const [gitRepo, setGitRepo] = useState("");
  const [dailyReport, setDailyReport] = useState("");

  const subdomain = company?.subdomain || sessionStorage.getItem("tenantos_tenant") || "";
  const token = sessionStorage.getItem("tenantos_token") || "";

  async function fetchOverview(fieldFilter = selectedField) {
    setLoading(true);
    setErrorMsg("");
    try {
      const q = fieldFilter ? `?field=${encodeURIComponent(fieldFilter)}` : "";
      const res = await fetch(`${API_BASE}/api/admin/hub/overview${q}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "x-tenant-subdomain": subdomain,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to fetch admin data");
      setOverview(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOverview(selectedField);
  }, [selectedField]);

  const filteredFields = useMemo(
    () => FIELDS.filter((f) => f.toLowerCase().includes(fieldSearch.trim().toLowerCase())),
    [fieldSearch]
  );

  function handlePayClick(recipientType, person, fallbackAmount = 2499) {
    const monthlyEstimate = person?.packageAmount
      ? Math.max(1, Math.round(Number(person.packageAmount) / 12))
      : fallbackAmount;
    setPaymentDraft({
      recipientType,
      recipientName: person?.name || "Workspace Subscription",
      recipientEmail: person?.email || "",
      amountInInr: monthlyEstimate,
    });
    setTab("billing");
  }

  async function handleRazorpayCheckout(e) {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");

    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setErrorMsg("Razorpay checkout script failed to load");
      return;
    }

    try {
      const orderRes = await fetch(`${API_BASE}/api/admin/hub/billing/razorpay-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
          "x-tenant-subdomain": subdomain,
        },
        body: JSON.stringify({
          amountInInr: Number(paymentDraft.amountInInr),
          purpose: paymentDraft.recipientType,
          recipientEmail: paymentDraft.recipientEmail,
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderData?.error || "Could not create Razorpay order");

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: overview.company?.companyName || company?.companyName || "TenantOS",
        description: `${paymentDraft.recipientType} — ${paymentDraft.recipientName}`,
        order_id: orderData.orderId,
        handler: async (response) => {
          const verifyRes = await fetch(`${API_BASE}/api/admin/hub/billing/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: token ? `Bearer ${token}` : "",
              "x-tenant-subdomain": subdomain,
            },
            body: JSON.stringify({
              ...response,
              recipientType: paymentDraft.recipientType,
              recipientEmail: paymentDraft.recipientEmail,
              amountInInr: Number(paymentDraft.amountInInr),
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) throw new Error(verifyData?.error || "Signature verification failed");
          setStatusMsg(`Payment verified: ${response.razorpay_payment_id}`);
          fetchOverview(selectedField);
        },
      });
      rzp.open();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleAddJob(e) {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch(`${API_BASE}/api/admin/hub/recruitment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
        "x-tenant-subdomain": subdomain,
      },
      body: JSON.stringify({
        title: jobTitle,
        field: jobField,
        openings: Number(jobOpenings) || 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) return setErrorMsg(data?.error || "Failed to add job");
    setJobTitle("");
    setJobOpenings(1);
    setStatusMsg("Job opening saved to MongoDB");
    fetchOverview(selectedField);
  }

  async function handleAddTeam(e) {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch(`${API_BASE}/api/admin/hub/team-roles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
        "x-tenant-subdomain": subdomain,
      },
      body: JSON.stringify({
        project: projectName,
        lead: teamLead,
        gitRepo,
        dailyReport,
      }),
    });
    const data = await res.json();
    if (!res.ok) return setErrorMsg(data?.error || "Failed to save team");
    setProjectName("");
    setTeamLead("");
    setGitRepo("");
    setDailyReport("");
    setStatusMsg("Team & repository report saved to MongoDB");
    fetchOverview(selectedField);
  }

  const openRoles = overview.sections?.recruitment?.openRoles || [];
  const teams = overview.sections?.team_and_roles?.teams || [];
  const history = overview.sections?.billing_payments?.history || [];

  return (
    <div className="min-h-screen w-full bg-black text-white flex">
      <aside className="w-64 shrink-0 border-r border-zinc-800 bg-zinc-950 p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-yellow-400 font-bold text-lg">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
            {overview.company?.companyName || company?.companyName || "Admin Hub"}
          </div>
          <p className="text-xs text-zinc-400 mt-1">/admin · Admin Portal</p>

          <nav className="mt-6 space-y-1.5">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                  tab === item.key
                    ? "bg-yellow-400 text-black font-semibold"
                    : "text-zinc-300 hover:bg-zinc-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-zinc-800 space-y-2">
          <div className="text-xs text-zinc-400 truncate">{user?.name || user?.email || "Admin"}</div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2 rounded-lg border border-zinc-700 text-xs hover:bg-zinc-900"
          >
            Logout
          </button>
          <button
            type="button"
            onClick={onSwitchWorkspace}
            className="w-full py-2 rounded-lg text-xs text-yellow-300 hover:underline"
          >
            ← Switch Workspace
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        {statusMsg && (
          <div className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
            {errorMsg}
          </div>
        )}

        {tab === "report" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold">Employees & Work Report</h1>
                <p className="text-sm text-zinc-400">Field-wise packages, payment history & Pay handoff</p>
              </div>
              <select
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="rounded-lg bg-zinc-950 border border-zinc-700 px-4 py-2 text-sm text-yellow-300"
              >
                {FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-lg font-semibold mb-3">Employees ({selectedField})</h2>
              {loading ? (
                <p className="text-sm text-zinc-400">Loading...</p>
              ) : overview.employees.length === 0 ? (
                <p className="text-sm text-zinc-400">No employee records in database for {selectedField}.</p>
              ) : (
                <div className="space-y-2.5">
                  {overview.employees.map((emp) => (
                    <div
                      key={emp.email}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-black p-3.5 text-sm"
                    >
                      <div>
                        <div className="font-semibold">{emp.name}</div>
                        <div className="text-xs text-zinc-400">
                          Package: ₹{Number(emp.packageAmount || 0).toLocaleString("en-IN")} · Last Paid:{" "}
                          {emp.lastPaymentDate || "N/A"} · Status: {emp.currentMonthStatus || "Pending"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePayClick("employee", emp)}
                        className="px-4 py-1.5 rounded-lg bg-yellow-400 text-black font-semibold text-xs hover:bg-yellow-300"
                      >
                        Pay
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-lg font-semibold mb-3">Managers</h2>
              {overview.managers.length === 0 ? (
                <p className="text-sm text-zinc-400">No manager records in database.</p>
              ) : (
                <div className="space-y-2.5">
                  {overview.managers.map((mgr) => (
                    <div
                      key={mgr.email}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-black p-3.5 text-sm"
                    >
                      <div>
                        <div className="font-semibold">{mgr.name}</div>
                        <div className="text-xs text-zinc-400">
                          Package: ₹{Number(mgr.packageAmount || 0).toLocaleString("en-IN")} · Last Paid:{" "}
                          {mgr.lastPaymentDate || "N/A"} · Status: {mgr.currentMonthStatus || "Pending"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePayClick("manager", mgr)}
                        className="px-4 py-1.5 rounded-lg bg-yellow-400 text-black font-semibold text-xs hover:bg-yellow-300"
                      >
                        Pay
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "hours" && (
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-bold">All Work Hours</h1>
              <p className="text-sm text-zinc-400">Manager session timings & field-filtered Employee logs</p>
            </div>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-lg font-semibold mb-3">Manager Timings</h2>
              {overview.managers.length === 0 ? (
                <p className="text-sm text-zinc-400">No manager timing logs yet.</p>
              ) : (
                <div className="space-y-2.5 text-sm">
                  {overview.managers.map((m) => (
                    <div key={m.email} className="rounded-lg border border-zinc-800 bg-black p-3.5">
                      <div className="font-semibold">{m.name}</div>
                      <div className="text-xs text-zinc-400 mt-1">
                        Registered: {m.registerTime ? new Date(m.registerTime).toLocaleString() : "—"} · Login:{" "}
                        {m.loginTime ? new Date(m.loginTime).toLocaleString() : "—"} · Back/Logout:{" "}
                        {m.logoutTime ? new Date(m.logoutTime).toLocaleString() : "—"} · Duration:{" "}
                        {m.activeMinutes || 0} mins
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-lg font-semibold">Employee Timings</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Search field..."
                    value={fieldSearch}
                    onChange={(e) => setFieldSearch(e.target.value)}
                    className="rounded-lg bg-black border border-zinc-700 px-3 py-1.5 text-sm"
                  />
                  <select
                    value={selectedField}
                    onChange={(e) => setSelectedField(e.target.value)}
                    className="rounded-lg bg-black border border-zinc-700 px-3 py-1.5 text-sm text-yellow-300"
                  >
                    {filteredFields.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {overview.employees.length === 0 ? (
                <p className="text-sm text-zinc-400">No employee logs for {selectedField}.</p>
              ) : (
                <div className="space-y-2.5 text-sm">
                  {overview.employees.map((e) => (
                    <div key={e.email} className="rounded-lg border border-zinc-800 bg-black p-3.5">
                      <div className="font-semibold">
                        {e.name} · <span className="text-yellow-300">{e.field}</span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-1">
                        Login: {e.loginTime ? new Date(e.loginTime).toLocaleString() : "—"} · Working Hours:{" "}
                        {e.workingHours || 0}h · Logout/Back:{" "}
                        {e.logoutTime ? new Date(e.logoutTime).toLocaleString() : "—"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "teams" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Team & Roles</h1>
              <p className="text-sm text-zinc-400">Active projects, team leads, Git repositories & daily reports</p>
            </div>

            <form onSubmit={handleAddTeam} className="grid md:grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <input
                required
                placeholder="Project Name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Team Leader Name"
                value={teamLead}
                onChange={(e) => setTeamLead(e.target.value)}
                className="rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <input
                placeholder="Git Repository URL"
                value={gitRepo}
                onChange={(e) => setGitRepo(e.target.value)}
                className="rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <input
                placeholder="Daily Work Report"
                value={dailyReport}
                onChange={(e) => setDailyReport(e.target.value)}
                className="rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="md:col-span-2 rounded-lg bg-yellow-400 text-black font-semibold py-2.5 text-sm hover:bg-yellow-300"
              >
                Save Project & Team Report
              </button>
            </form>

            <div className="space-y-3">
              {teams.length === 0 ? (
                <p className="text-sm text-zinc-400">No project teams saved yet.</p>
              ) : (
                teams.map((t, i) => (
                  <div key={t.id || i} className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
                    <div className="font-semibold text-yellow-300">{t.project}</div>
                    <div className="text-xs text-zinc-300 mt-1">Lead: {t.lead} · Repo: {t.gitRepo || "—"}</div>
                    <div className="text-xs text-zinc-400 mt-1">Report: {t.dailyReport || "—"}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "recruitment" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Recruitment</h1>
              <p className="text-sm text-zinc-400">Open job roles & required headcount</p>
            </div>

            <form onSubmit={handleAddJob} className="grid md:grid-cols-4 gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <input
                required
                placeholder="Job Title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="md:col-span-2 rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <select
                value={jobField}
                onChange={(e) => setJobField(e.target.value)}
                className="rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              >
                {FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={jobOpenings}
                onChange={(e) => setJobOpenings(e.target.value)}
                className="rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="md:col-span-4 rounded-lg bg-yellow-400 text-black font-semibold py-2.5 text-sm hover:bg-yellow-300"
              >
                Publish Job Opening
              </button>
            </form>

            <div className="space-y-2.5">
              {openRoles.length === 0 ? (
                <p className="text-sm text-zinc-400">No open job openings in database.</p>
              ) : (
                openRoles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
                    <div>
                      <div className="font-semibold">{r.title}</div>
                      <div className="text-xs text-zinc-400">Field: {r.field} · Status: {r.status || "Open"}</div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-yellow-400/15 text-yellow-300 text-xs font-semibold">
                      {r.openings} Needed
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "billing" && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Billing & Payments</h1>
              <p className="text-sm text-zinc-400">Real Razorpay order & HMAC signature verification</p>
            </div>

            <form onSubmit={handleRazorpayCheckout} className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4 max-w-xl">
              <div className="text-sm text-zinc-300">
                Target: <span className="text-yellow-300 font-semibold">{paymentDraft.recipientName}</span> (
                {paymentDraft.recipientType})
              </div>
              <input
                type="email"
                placeholder="Recipient Email (optional for subscription)"
                value={paymentDraft.recipientEmail}
                onChange={(e) => setPaymentDraft((p) => ({ ...p, recipientEmail: e.target.value }))}
                className="w-full rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <input
                type="number"
                min={1}
                required
                value={paymentDraft.amountInInr}
                onChange={(e) => setPaymentDraft((p) => ({ ...p, amountInInr: e.target.value }))}
                className="w-full rounded-lg bg-black border border-zinc-800 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-yellow-400 text-black font-semibold py-3 text-sm hover:bg-yellow-300"
              >
                Pay ₹{Number(paymentDraft.amountInInr || 0).toLocaleString("en-IN")} via Razorpay
              </button>
            </form>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-base font-semibold mb-3">Verified Transactions</h2>
              {history.length === 0 ? (
                <p className="text-sm text-zinc-400">No verified payments yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {history.map((tx, i) => (
                    <div key={tx.paymentId || i} className="flex justify-between rounded-lg bg-black border border-zinc-800 p-3">
                      <span>{tx.recipientEmail || tx.recipientType} · {tx.paymentId}</span>
                      <span className="text-emerald-400 font-semibold">₹{tx.amountInInr} ({tx.status})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
