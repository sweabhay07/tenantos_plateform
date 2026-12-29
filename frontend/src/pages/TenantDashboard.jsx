import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function TenantDashboard({ tenant, subdomain, user, onLogout }) {
  const isAdmin = user?.role === "Admin";
  const accent = tenant?.branding?.primaryColor || "#facc15";
  const token = localStorage.getItem("tenantos_token") || "";

  const headers = {
    "Content-Type": "application/json",
    "x-tenant-subdomain": subdomain,
    Authorization: `Bearer ${token}`,
  };

  const [tab, setTab] = useState("tasks");
  const [notice, setNotice] = useState("");

  const [tasks, setTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");

  const [activeEntry, setActiveEntry] = useState(null);
  const [myEntries, setMyEntries] = useState([]);
  const [teamEntries, setTeamEntries] = useState([]);
  const [workNote, setWorkNote] = useState("");

  const [members, setMembers] = useState([]);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newRole, setNewRole] = useState("Viewer");

  const [billing, setBilling] = useState(null);
  const [payMethod, setPayMethod] = useState("UPI");
  const [paying, setPaying] = useState(false);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const loadTasks = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/tasks`, { headers });
      const data = await res.json();
      if (res.ok) setTasks(data.tasks || data || []);
    } catch {}
  };

  const loadMyTime = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/time/me`, { headers });
      const data = await res.json();
      if (res.ok) {
        setActiveEntry(data.active || null);
        setMyEntries(data.entries || []);
      }
    } catch {}
  };

  const loadTeam = async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch(`${API_BASE}/api/team`, { headers });
      const data = await res.json();
      if (res.ok) setMembers(data.users || []);
    } catch {}
  };

  const loadTeamTime = async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch(`${API_BASE}/api/time/team`, { headers });
      const data = await res.json();
      if (res.ok) setTeamEntries(data.entries || []);
    } catch {}
  };

  const loadBilling = async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch(`${API_BASE}/api/billing/summary`, { headers });
      const data = await res.json();
      if (res.ok) setBilling(data);
    } catch {}
  };

  useEffect(() => {
    loadTasks();
    loadMyTime();
    if (isAdmin) {
      loadTeam();
      loadTeamTime();
      loadBilling();
    }
  }, [subdomain]);

  const createTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch(`${API_BASE}/api/tasks`, {
      method: "POST",
      headers,
      body: JSON.stringify({ title: taskTitle.trim(), description: taskDesc.trim() }),
    });
    if (res.ok) {
      setTaskTitle("");
      setTaskDesc("");
      flash("Task created");
      loadTasks();
    } else {
      const d = await res.json().catch(() => ({}));
      flash(d.error || "Could not create task");
    }
  };

  const clockIn = async () => {
    const res = await fetch(`${API_BASE}/api/time/clock-in`, {
      method: "POST",
      headers,
      body: JSON.stringify({ note: workNote || "General work" }),
    });
    const d = await res.json();
    if (res.ok) {
      setWorkNote("");
      flash("Clocked in!");
      loadMyTime();
      if (isAdmin) loadTeamTime();
    } else {
      flash(d.error || "Clock-in failed");
    }
  };

  const clockOut = async () => {
    const res = await fetch(`${API_BASE}/api/time/clock-out`, {
      method: "POST",
      headers,
    });
    const d = await res.json();
    if (res.ok) {
      flash("Clocked out!");
      loadMyTime();
      if (isAdmin) loadTeamTime();
    } else {
      flash(d.error || "Clock-out failed");
    }
  };

  const addMember = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/team`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: newName,
        email: newEmail,
        password: newPass,
        role: newRole,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setNewName("");
      setNewEmail("");
      setNewPass("");
      setNewRole("Viewer");
      flash("Team member added");
      loadTeam();
      loadBilling();
    } else {
      flash(d.error || "Failed to add member");
    }
  };

  const removeMember = async (id) => {
    const res = await fetch(`${API_BASE}/api/team/${id}`, {
      method: "DELETE",
      headers,
    });
    if (res.ok) {
      flash("Member removed");
      loadTeam();
      loadBilling();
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
      if (res.ok) {
        flash(d.message || "Payment successful! Receipt emailed.");
        loadBilling();
      } else {
        flash(d.error || "Payment failed");
      }
    } finally {
      setPaying(false);
    }
  };

  const handleLogoutClick = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, { method: "POST", headers });
    } catch {}
    onLogout();
  };

  const navItems = [
    { id: "tasks", label: "Tasks" },
    { id: "time", label: "Time Tracking" },
    ...(isAdmin
      ? [
          { id: "team", label: "Team & Roles" },
          { id: "billing", label: "Billing & Payments" },
        ]
      : []),
  ];

  return (
    <div style={s.page}>
      <aside style={s.sidebar}>
        <div>
          <div style={s.brandRow}>
            <span style={{ ...s.dot, backgroundColor: accent }} />
            <span style={s.brandName}>{tenant?.name || subdomain}</span>
          </div>
          <div style={s.subBadge}>{subdomain}.localhost:5173</div>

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
          <div style={s.userBox}>
            <div style={s.userName}>{user?.name || user?.email}</div>
            <div style={{ ...s.rolePill, color: accent }}>{user?.role}</div>
          </div>
          <button onClick={handleLogoutClick} style={s.logoutBtn}>
            Logout
          </button>
          <a href="http://localhost:5173" style={s.switchLink}>
            ← Switch Workspace
          </a>
        </div>
      </aside>

      <main style={s.main}>
        {notice && (
          <div style={{ ...s.notice, borderColor: accent }}>{notice}</div>
        )}

        {tab === "tasks" && (
          <section>
            <h1 style={s.h1}>Tasks</h1>
            <p style={s.sub}>Isolated workspace tasks for {tenant?.name || subdomain}.</p>

            <form onSubmit={createTask} style={s.cardRow}>
              <input
                style={s.input}
                placeholder="New task title..."
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                required
              />
              <input
                style={s.input}
                placeholder="Short description (optional)"
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
              />
              <button type="submit" style={{ ...s.btn, backgroundColor: accent }}>
                + Add Task
              </button>
            </form>

            <div style={s.list}>
              {tasks.length === 0 ? (
                <div style={s.empty}>No tasks yet. Add your first task above.</div>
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
            <h1 style={s.h1}>Time Tracking</h1>
            <p style={s.sub}>
              {activeEntry
                ? `Currently clocked in since ${new Date(activeEntry.clockIn).toLocaleTimeString()}`
                : "Clock in to start tracking your work hours."}
            </p>

            <div style={s.cardRow}>
              <input
                style={s.input}
                placeholder="What are you working on?"
                value={workNote}
                onChange={(e) => setWorkNote(e.target.value)}
                disabled={Boolean(activeEntry)}
              />
              {activeEntry ? (
                <button onClick={clockOut} style={{ ...s.btn, backgroundColor: "#ef4444", color: "#ffffff" }}>
                  Clock Out
                </button>
              ) : (
                <button onClick={clockIn} style={{ ...s.btn, backgroundColor: accent }}>
                  Clock In
                </button>
              )}
            </div>

            <h3 style={s.h3}>My Logs</h3>
            <div style={s.list}>
              {myEntries.length === 0 ? (
                <div style={s.empty}>No time logs yet.</div>
              ) : (
                myEntries.map((e) => (
                  <div key={e._id} style={s.item}>
                    <div>
                      <div style={s.itemTitle}>{e.note}</div>
                      <div style={s.itemSub}>
                        In: {new Date(e.clockIn).toLocaleString()}
                        {e.clockOut ? ` · Out: ${new Date(e.clockOut).toLocaleString()}` : " · Active"}
                      </div>
                    </div>
                    <span style={s.tag}>
                      {e.clockOut ? `${e.durationMinutes} min` : "Live"}
                    </span>
                  </div>
                ))
              )}
            </div>

            {isAdmin && (
              <>
                <h3 style={{ ...s.h3, marginTop: 28 }}>All Team Logs (Admin Only)</h3>
                <div style={s.list}>
                  {teamEntries.length === 0 ? (
                    <div style={s.empty}>No team logs yet.</div>
                  ) : (
                    teamEntries.map((e) => (
                      <div key={e._id} style={s.item}>
                        <div>
                          <div style={s.itemTitle}>
                            {e.userName} · {e.note}
                          </div>
                          <div style={s.itemSub}>
                            {e.userEmail} · {new Date(e.clockIn).toLocaleString()}
                          </div>
                        </div>
                        <span style={s.tag}>
                          {e.clockOut ? `${e.durationMinutes} min` : "Live"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {tab === "team" && isAdmin && (
          <section>
            <h1 style={s.h1}>Team &amp; Roles (Admin Only)</h1>
            <p style={s.sub}>Add Managers or Employees. They will login at {subdomain}.localhost:5173.</p>

            <form onSubmit={addMember} style={s.cardGrid}>
              <input style={s.input} placeholder="Full Name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              <input style={s.input} type="email" placeholder="Work Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
              <input style={s.input} type="password" placeholder="Password" value={newPass} onChange={(e) => setNewPass(e.target.value)} required />
              <select style={s.input} value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                <option value="Viewer">Viewer / Employee</option>
                <option value="Manager">Manager</option>
                <option value="Admin">Admin</option>
              </select>
              <button type="submit" style={{ ...s.btn, backgroundColor: accent }}>
                + Add Member
              </button>
            </form>

            <div style={s.list}>
              {members.map((m) => (
                <div key={m._id} style={s.item}>
                  <div>
                    <div style={s.itemTitle}>{m.name}</div>
                    <div style={s.itemSub}>{m.email}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={s.tag}>{m.role}</span>
                    {m.email !== user?.email && (
                      <button onClick={() => removeMember(m._id)} style={s.delBtn}>
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "billing" && isAdmin && (
          <section>
            <h1 style={s.h1}>Billing &amp; Payments (Admin Only)</h1>
            <p style={s.sub}>Manage plan, payment method, and email receipts.</p>

            <div style={s.statsGrid}>
              <div style={s.statCard}>
                <div style={s.statLabel}>Current Plan</div>
                <div style={s.statValue}>{billing?.plan?.name || "Pro Workspace"}</div>
                <div style={s.itemSub}>₹{billing?.plan?.price || 2499} / month</div>
              </div>
              <div style={s.statCard}>
                <div style={s.statLabel}>Seats Used</div>
                <div style={s.statValue}>
                  {billing?.usage?.seatsUsed ?? members.length} / {billing?.usage?.seatsLimit ?? 25}
                </div>
                <div style={s.itemSub}>Active users in DB</div>
              </div>
            </div>

            <div style={{ ...s.card, marginTop: 18 }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Pay / Renew Subscription</h3>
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
                <button
                  onClick={handlePay}
                  disabled={paying}
                  style={{ ...s.btn, backgroundColor: accent }}
                >
                  {paying ? "Processing..." : `Pay ₹${billing?.plan?.price || 2499}`}
                </button>
              </div>
            </div>

            <h3 style={{ ...s.h3, marginTop: 24 }}>Invoices</h3>
            <div style={s.list}>
              {(billing?.invoices || []).map((inv) => (
                <div key={inv.id} style={s.item}>
                  <div>
                    <div style={s.itemTitle}>{inv.id} · {inv.amount}</div>
                    <div style={s.itemSub}>{inv.date} · {inv.method || "UPI"}</div>
                  </div>
                  <span style={{ ...s.tag, color: "#4ade80" }}>{inv.status}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

const s = {
  page: {
    display: "flex",
    minHeight: "100vh",
    backgroundColor: "#000000",
    color: "#ffffff",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  sidebar: {
    width: 240,
    backgroundColor: "#0a0a0a",
    borderRight: "1px solid #222222",
    padding: 20,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    boxSizing: "border-box",
  },
  brandRow: { display: "flex", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: "50%" },
  brandName: { fontSize: 17, fontWeight: 700 },
  subBadge: { fontSize: 11, color: "#71717a", margin: "4px 0 20px" },
  nav: { display: "flex", flexDirection: "column", gap: 6 },
  navBtn: {
    border: "none",
    borderRadius: 8,
    padding: "10px 12px",
    textAlign: "left",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
  sideFoot: { display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #222222", paddingTop: 14 },
  userBox: { marginBottom: 4 },
  userName: { fontSize: 13, fontWeight: 600 },
  rolePill: { fontSize: 11, fontWeight: 700, textTransform: "uppercase" },
  logoutBtn: {
    backgroundColor: "#161616",
    border: "1px solid #2e2e2e",
    color: "#ffffff",
    borderRadius: 8,
    padding: "8px 12px",
    fontSize: 13,
    cursor: "pointer",
  },
  switchLink: { color: "#a1a1aa", fontSize: 12, textDecoration: "none", textAlign: "center" },
  main: { flex: 1, padding: 32, maxWidth: 920 },
  notice: {
    backgroundColor: "#111111",
    border: "1px solid #facc15",
    borderRadius: 8,
    padding: "10px 14px",
    fontSize: 13,
    marginBottom: 16,
  },
  h1: { margin: 0, fontSize: 24, fontWeight: 700 },
  h3: { margin: "18px 0 10px", fontSize: 15, color: "#e4e4e7" },
  sub: { margin: "6px 0 18px", fontSize: 13, color: "#a1a1aa" },
  cardRow: { display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" },
  cardGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 18 },
  input: {
    flex: 1,
    minWidth: 160,
    backgroundColor: "#141414",
    border: "1px solid #2e2e2e",
    borderRadius: 8,
    padding: "10px 12px",
    color: "#ffffff",
    fontSize: 13,
    outline: "none",
  },
  btn: {
    border: "none",
    borderRadius: 8,
    padding: "10px 16px",
    color: "#000000",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  item: {
    backgroundColor: "#0d0d0d",
    border: "1px solid #222222",
    borderRadius: 10,
    padding: "12px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  itemTitle: { fontSize: 14, fontWeight: 600 },
  itemSub: { fontSize: 12, color: "#71717a", marginTop: 2 },
  tag: {
    fontSize: 11,
    fontWeight: 600,
    backgroundColor: "#1a1a1a",
    border: "1px solid #2e2e2e",
    borderRadius: 999,
    padding: "4px 10px",
  },
  delBtn: {
    backgroundColor: "transparent",
    border: "1px solid #3f3f46",
    color: "#f87171",
    borderRadius: 6,
    padding: "4px 10px",
    fontSize: 12,
    cursor: "pointer",
  },
  empty: { color: "#71717a", fontSize: 13, padding: 14, border: "1px dashed #262626", borderRadius: 10 },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 },
  statCard: { backgroundColor: "#0d0d0d", border: "1px solid #222222", borderRadius: 12, padding: 18 },
  statLabel: { fontSize: 12, color: "#71717a" },
  statValue: { fontSize: 22, fontWeight: 700, margin: "6px 0 4px" },
  card: { backgroundColor: "#0d0d0d", border: "1px solid #222222", borderRadius: 12, padding: 18 },
  payRow: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" },
  methodBtn: {
    backgroundColor: "#141414",
    border: "1px solid #2e2e2e",
    borderRadius: 8,
    padding: "9px 14px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
};
