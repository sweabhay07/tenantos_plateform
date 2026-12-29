import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function AdminPortal({ tenant, subdomain, user, onLogout }) {
  const accent = tenant?.branding?.primaryColor || "#facc15";
  const token = localStorage.getItem("tenantos_token") || "";
  const headers = {
    "Content-Type": "application/json",
    "x-tenant-subdomain": subdomain,
    Authorization: `Bearer ${token}`,
  };

  const [tab, setTab] = useState("activity");
  const [notice, setNotice] = useState("");
  const [logs, setLogs] = useState([]);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teamEntries, setTeamEntries] = useState([]);
  const [billing, setBilling] = useState(null);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newRole, setNewRole] = useState("Manager");
  const [payMethod, setPayMethod] = useState("UPI");
  const [paying, setPaying] = useState(false);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const loadAll = async () => {
    try {
      const [aRes, mRes, tRes, tmRes, bRes] = await Promise.all([
        fetch(`${API_BASE}/api/activity`, { headers }),
        fetch(`${API_BASE}/api/team`, { headers }),
        fetch(`${API_BASE}/api/tasks`, { headers }),
        fetch(`${API_BASE}/api/time/team`, { headers }),
        fetch(`${API_BASE}/api/billing/summary`, { headers }),
      ]);
      if (aRes.ok) setLogs((await aRes.json()).logs || []);
      if (mRes.ok) setMembers((await mRes.json()).users || []);
      if (tRes.ok) {
        const d = await tRes.json();
        setTasks(d.tasks || d || []);
      }
      if (tmRes.ok) setTeamEntries((await tmRes.json()).entries || []);
      if (bRes.ok) setBilling(await bRes.json());
    } catch {}
  };

  useEffect(() => {
    loadAll();
  }, [subdomain]);

  const addMember = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/team`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: newName, email: newEmail, password: newPass, role: newRole }),
    });
    const d = await res.json();
    if (res.ok) {
      setNewName("");
      setNewEmail("");
      setNewPass("");
      flash(`${newRole} account created for ${d.credentials?.email}`);
      loadAll();
    } else {
      flash(d.error || "Failed to add member");
    }
  };

  const removeMember = async (id) => {
    const res = await fetch(`${API_BASE}/api/team/${id}`, { method: "DELETE", headers });
    if (res.ok) {
      flash("Account removed");
      loadAll();
    }
  };

  const handlePay = async () => {
    setPaying(true);
    try {
      const res = await fetch(`${API_BASE}/api/billing/pay`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          method: payMethod,
          amount: billing?.plan?.price || 2499,
          planName: billing?.plan?.name || "Pro Workspace",
        }),
      });
      const d = await res.json();
      flash(d.message || d.error || "Payment processed");
      if (res.ok) loadAll();
    } finally {
      setPaying(false);
    }
  };

  const navItems = [
    { id: "activity", label: "Activity Log" },
    { id: "team", label: "Team & Roles" },
    { id: "tasks", label: "All Tasks" },
    { id: "time", label: "All Work Hours" },
    { id: "billing", label: "Billing & Payments" },
  ];

  return (
    <div style={s.page}>
      <aside style={s.sidebar}>
        <div>
          <div style={s.brandRow}>
            <span style={{ ...s.dot, backgroundColor: accent }} />
            <span style={s.brandName}>{tenant?.name || subdomain}</span>
          </div>
          <div style={s.portalBadge}>/admin · Admin Portal</div>
          <div style={s.nav}>
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                style={{
                  ...s.navBtn,
                  backgroundColor: tab === item.id ? accent : "transparent",
                  color: tab === item.id ? "#000000" : "#d4d4d8",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div style={s.sideFoot}>
          <div style={s.userName}>{user?.name || user?.email}</div>
          <div style={{ ...s.rolePill, color: accent }}>ADMIN</div>
          <button onClick={onLogout} style={s.logoutBtn}>Logout</button>
          <a href="http://localhost:5173" style={s.switchLink}>← Switch Workspace</a>
        </div>
      </aside>

      <main style={s.main}>
        {notice && <div style={{ ...s.notice, borderColor: accent }}>{notice}</div>}

        {tab === "activity" && (
          <section>
            <div style={s.headRow}>
              <div>
                <h1 style={s.h1}>Activity Log</h1>
                <p style={s.sub}>Poora record: kisne kab kya kiya.</p>
              </div>
              <button onClick={loadAll} style={s.ghostBtn}>Refresh</button>
            </div>
            <div style={s.list}>
              {logs.length === 0 ? (
                <div style={s.empty}>No activity recorded yet.</div>
              ) : (
                logs.map((l) => (
                  <div key={l._id} style={s.item}>
                    <div>
                      <div style={s.itemTitle}>{l.actorName} ({l.actorRole}) — {l.details}</div>
                      <div style={s.itemSub}>{l.actorEmail} · {new Date(l.createdAt).toLocaleString()}</div>
                    </div>
                    <span style={{ ...s.tag, color: accent }}>{l.action}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "team" && (
          <section>
            <h1 style={s.h1}>Team &amp; Roles</h1>
            <p style={s.sub}>Admin kisi bhi role ka account create ya delete kar sakta hai.</p>
            <form onSubmit={addMember} style={s.cardGrid}>
              <input style={s.input} placeholder="Full Name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              <input style={s.input} type="email" placeholder="Work Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
              <input style={s.input} type="text" placeholder="Password (min 6)" value={newPass} onChange={(e) => setNewPass(e.target.value)} required />
              <select style={s.input} value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                <option value="Manager">Manager</option>
                <option value="Viewer">Employee</option>
                <option value="Admin">Admin</option>
              </select>
              <button type="submit" style={{ ...s.btn, backgroundColor: accent }}>+ Create Account</button>
            </form>
            <div style={s.list}>
              {members.length === 0 ? (
                <div style={s.empty}>No team members yet.</div>
              ) : (
                members.map((m) => (
                  <div key={m._id} style={s.item}>
                    <div>
                      <div style={s.itemTitle}>{m.name}</div>
                      <div style={s.itemSub}>{m.email}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={s.tag}>{m.role === "Viewer" ? "Employee" : m.role}</span>
                      {m.email !== user?.email && (
                        <button onClick={() => removeMember(m._id)} style={s.delBtn}>Remove</button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "tasks" && (
          <section>
            <h1 style={s.h1}>All Tasks</h1>
            <p style={s.sub}>Poori company ke tasks.</p>
            <div style={s.list}>
              {tasks.length === 0 ? (
                <div style={s.empty}>No tasks yet.</div>
              ) : (
                tasks.map((t) => (
                  <div key={t._id || t.id} style={s.item}>
                    <div>
                      <div style={s.itemTitle}>{t.title}</div>
                      {t.description && <div style={s.itemSub}>{t.description}</div>}
                    </div>
                    <span style={s.tag}>{t.status || "Todo"}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "time" && (
          <section>
            <h1 style={s.h1}>All Work Hours</h1>
            <p style={s.sub}>Sabhi employees aur managers ke clock-in/clock-out logs.</p>
            <div style={s.list}>
              {teamEntries.length === 0 ? (
                <div style={s.empty}>No work logs yet.</div>
              ) : (
                teamEntries.map((e) => (
                  <div key={e._id} style={s.item}>
                    <div>
                      <div style={s.itemTitle}>{e.userName} · {e.note}</div>
                      <div style={s.itemSub}>{e.userEmail} · {new Date(e.clockIn).toLocaleString()}</div>
                    </div>
                    <span style={s.tag}>{e.clockOut ? `${e.durationMinutes} min` : "Live"}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "billing" && (
          <section>
            <h1 style={s.h1}>Billing &amp; Payments</h1>
            <p style={s.sub}>Subscription aur invoices (sirf Admin).</p>
            <div style={s.statsGrid}>
              <div style={s.statCard}>
                <div style={s.statLabel}>Current Plan</div>
                <div style={s.statValue}>{billing?.plan?.name || "Pro Workspace"}</div>
                <div style={s.itemSub}>₹{billing?.plan?.price || 2499} / month</div>
              </div>
              <div style={s.statCard}>
                <div style={s.statLabel}>Seats Used</div>
                <div style={s.statValue}>{billing?.usage?.seatsUsed ?? members.length} / {billing?.usage?.seatsLimit ?? 25}</div>
              </div>
            </div>
            <div style={{ ...s.card, marginTop: 18 }}>
              <div style={s.payRow}>
                {["UPI", "Card", "Net Banking"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    style={{
                      ...s.methodBtn,
                      borderColor: payMethod === m ? accent : "#2e2e2e",
                      color: payMethod === m ? accent : "#d4d4d8",
                    }}
                  >
                    {m}
                  </button>
                ))}
                <button onClick={handlePay} disabled={paying} style={{ ...s.btn, backgroundColor: accent }}>
                  {paying ? "Processing..." : `Pay ₹${billing?.plan?.price || 2499}`}
                </button>
              </div>
            </div>
            <h3 style={s.h3}>Invoices</h3>
            <div style={s.list}>
              {(billing?.invoices || []).length === 0 ? (
                <div style={s.empty}>No invoices yet.</div>
              ) : (
                billing.invoices.map((inv) => (
                  <div key={inv.id} style={s.item}>
                    <div>
                      <div style={s.itemTitle}>{inv.id} · {inv.amount}</div>
                      <div style={s.itemSub}>{inv.date} · {inv.method}</div>
                    </div>
                    <span style={{ ...s.tag, color: "#4ade80" }}>{inv.status}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

const s = {
  page: { display: "flex", minHeight: "100vh", backgroundColor: "#000000", color: "#ffffff", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" },
  sidebar: { width: 245, backgroundColor: "#0a0a0a", borderRight: "1px solid #222222", padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between" },
  brandRow: { display: "flex", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: "50%" },
  brandName: { fontSize: 17, fontWeight: 700 },
  portalBadge: { fontSize: 11, color: "#71717a", margin: "4px 0 20px", fontFamily: "ui-monospace, monospace" },
  nav: { display: "flex", flexDirection: "column", gap: 6 },
  navBtn: { border: "none", borderRadius: 8, padding: "10px 12px", textAlign: "left", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  sideFoot: { display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #222222", paddingTop: 14 },
  userName: { fontSize: 13, fontWeight: 600 },
  rolePill: { fontSize: 11, fontWeight: 700 },
  logoutBtn: { backgroundColor: "#161616", border: "1px solid #2e2e2e", color: "#ffffff", borderRadius: 8, padding: "8px 12px", fontSize: 13, cursor: "pointer" },
  switchLink: { color: "#a1a1aa", fontSize: 12, textDecoration: "none", textAlign: "center" },
  main: { flex: 1, padding: 32, maxWidth: 960 },
  headRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start" },
  notice: { backgroundColor: "#111111", border: "1px solid #facc15", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 16 },
  h1: { margin: 0, fontSize: 24, fontWeight: 700 },
  h3: { margin: "20px 0 10px", fontSize: 15, color: "#e4e4e7" },
  sub: { margin: "6px 0 18px", fontSize: 13, color: "#a1a1aa" },
  cardGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 18 },
  input: { backgroundColor: "#141414", border: "1px solid #2e2e2e", borderRadius: 8, padding: "10px 12px", color: "#ffffff", fontSize: 13, outline: "none" },
  btn: { border: "none", borderRadius: 8, padding: "10px 16px", color: "#000000", fontWeight: 700, fontSize: 13, cursor: "pointer" },
  ghostBtn: { backgroundColor: "#141414", border: "1px solid #2e2e2e", color: "#d4d4d8", borderRadius: 8, padding: "8px 12px", fontSize: 12, cursor: "pointer" },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  item: { backgroundColor: "#0d0d0d", border: "1px solid #222222", borderRadius: 10, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 },
  itemTitle: { fontSize: 14, fontWeight: 600 },
  itemSub: { fontSize: 12, color: "#71717a", marginTop: 2 },
  tag: { fontSize: 11, fontWeight: 600, backgroundColor: "#1a1a1a", border: "1px solid #2e2e2e", borderRadius: 999, padding: "4px 10px" },
  delBtn: { backgroundColor: "transparent", border: "1px solid #3f3f46", color: "#f87171", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer" },
  empty: { color: "#71717a", fontSize: 13, padding: 14, border: "1px dashed #262626", borderRadius: 10 },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 },
  statCard: { backgroundColor: "#0d0d0d", border: "1px solid #222222", borderRadius: 12, padding: 18 },
  statLabel: { fontSize: 12, color: "#71717a" },
  statValue: { fontSize: 22, fontWeight: 700, margin: "6px 0 4px" },
  card: { backgroundColor: "#0d0d0d", border: "1px solid #222222", borderRadius: 12, padding: 18 },
  payRow: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" },
  methodBtn: { backgroundColor: "#141414", border: "1px solid #2e2e2e", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
};
