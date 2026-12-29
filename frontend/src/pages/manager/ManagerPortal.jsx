import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function ManagerPortal({ tenant, user, onLogout }) {
  const accent = tenant?.branding?.primaryColor || "#facc15";
  const token = localStorage.getItem("tenantos_token") || "";
  const headers = {
    "Content-Type": "application/json",
    "x-tenant-subdomain": tenant.subdomain,
    Authorization: `Bearer ${token}`,
  };

  const [tab, setTab] = useState("report");
  const [notice, setNotice] = useState("");
  const [report, setReport] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activeEntry, setActiveEntry] = useState(null);
  const [workNote, setWorkNote] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3200);
  };

  const loadAll = async () => {
    try {
      const [rRes, tRes, myRes] = await Promise.all([
        fetch(`${API_BASE}/api/tasks/employee-report`, { headers }),
        fetch(`${API_BASE}/api/tasks`, { headers }),
        fetch(`${API_BASE}/api/time/me`, { headers }),
      ]);
      if (rRes.ok) setReport((await rRes.json()).report || []);
      if (tRes.ok) setTasks((await tRes.json()).tasks || []);
      if (myRes.ok) setActiveEntry((await myRes.json()).active || null);
    } catch {}
  };

  useEffect(() => {
    loadAll();
  }, [tenant.subdomain]);

  const createTask = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/tasks`, {
      method: "POST",
      headers,
      body: JSON.stringify({ title, description, assignedToEmail }),
    });
    const d = await res.json();
    if (res.ok) {
      setTitle("");
      setDescription("");
      setAssignedToEmail("");
      flash("Task assigned!");
      loadAll();
    } else {
      flash(d.error || "Failed");
    }
  };

  const clockIn = async () => {
    const res = await fetch(`${API_BASE}/api/time/clock-in`, {
      method: "POST",
      headers,
      body: JSON.stringify({ note: workNote || "Manager work" }),
    });
    if (res.ok) { setWorkNote(""); flash("Clocked in"); loadAll(); }
  };

  const clockOut = async () => {
    const res = await fetch(`${API_BASE}/api/time/clock-out`, { method: "POST", headers });
    if (res.ok) { flash("Clocked out"); loadAll(); }
  };

  return (
    <div style={s.page}>
      <aside style={s.sidebar}>
        <div>
          <div style={s.brand}>{tenant.name}</div>
          <div style={s.badge}>/manager · Manager Portal</div>
          <div style={s.nav}>
            {[
              { id: "report", label: "Employee Work Report" },
              { id: "tasks", label: "Assign & Track Tasks" },
              { id: "time", label: "My Clock In / Out" },
            ].map((item) => (
              <button key={item.id} onClick={() => setTab(item.id)} style={{ ...s.navBtn, backgroundColor: tab === item.id ? accent : "transparent", color: tab === item.id ? "#000" : "#d4d4d8" }}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div style={s.foot}>
          <div style={s.user}>{user.name || user.email}</div>
          <button onClick={onLogout} style={s.logout}>Logout</button>
        </div>
      </aside>

      <main style={s.main}>
        {notice && <div style={{ ...s.notice, borderColor: accent }}>{notice}</div>}

        {tab === "report" && (
          <section>
            <h1 style={s.h1}>Employee Work Summary</h1>
            <p style={s.sub}>Real MongoDB data: kis employee ne kitne tasks complete kiye aur kitna time kaam kiya.</p>
            <div style={s.list}>
              {report.length === 0 ? (
                <div style={s.empty}>Abhi koi registered employee nahi hai.</div>
              ) : (
                report.map((r) => (
                  <div key={r.id} style={s.item}>
                    <div>
                      <div style={s.title}>{r.name} ({r.email})</div>
                      <div style={s.subText}>Tasks: {r.doneTasks}/{r.totalTasks} Done · Total Work: {r.totalMinutes} min</div>
                    </div>
                    <span style={{ ...s.tag, color: r.isWorking ? "#4ade80" : "#a1a1aa" }}>
                      {r.isWorking ? `Working: ${r.currentNote || "Active"}` : "Offline"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "tasks" && (
          <section>
            <h1 style={s.h1}>Assign Tasks</h1>
            <form onSubmit={createTask} style={s.gridForm}>
              <input style={s.input} placeholder="Task Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <input style={s.input} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
              <select style={s.input} value={assignedToEmail} onChange={(e) => setAssignedToEmail(e.target.value)}>
                <option value="">Select Employee</option>
                {report.map((r) => (
                  <option key={r.id} value={r.email}>{r.name} ({r.email})</option>
                ))}
              </select>
              <button type="submit" style={{ ...s.btn, backgroundColor: accent }}>Assign Task</button>
            </form>
            <div style={s.list}>
              {tasks.map((t) => (
                <div key={t._id} style={s.item}>
                  <div>
                    <div style={s.title}>{t.title}</div>
                    <div style={s.subText}>Assigned to: {t.assignedToEmail || "Unassigned"}</div>
                  </div>
                  <span style={s.tag}>{t.status}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "time" && (
          <section>
            <h1 style={s.h1}>My Work Hours</h1>
            <div style={s.row}>
              <input style={s.input} placeholder="Work note..." value={workNote} onChange={(e) => setWorkNote(e.target.value)} disabled={Boolean(activeEntry)} />
              {activeEntry ? (
                <button onClick={clockOut} style={{ ...s.btn, backgroundColor: "#ef4444", color: "#fff" }}>Clock Out</button>
              ) : (
                <button onClick={clockIn} style={{ ...s.btn, backgroundColor: accent }}>Clock In</button>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

const s = {
  page: { display: "flex", minHeight: "100vh", backgroundColor: "#000", color: "#fff", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" },
  sidebar: { width: 245, backgroundColor: "#0a0a0a", borderRight: "1px solid #222", padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between" },
  brand: { fontSize: 18, fontWeight: 700 },
  badge: { fontSize: 11, color: "#71717a", margin: "4px 0 20px", fontFamily: "ui-monospace, monospace" },
  nav: { display: "flex", flexDirection: "column", gap: 6 },
  navBtn: { border: "none", borderRadius: 8, padding: "10px 12px", textAlign: "left", fontWeight: 600, fontSize: 13, cursor: "pointer" },
  foot: { borderTop: "1px solid #222", paddingTop: 14, display: "flex", flexDirection: "column", gap: 8 },
  user: { fontSize: 13, fontWeight: 600 },
  logout: { backgroundColor: "#161616", border: "1px solid #2e2e2e", color: "#fff", borderRadius: 8, padding: 8, cursor: "pointer" },
  main: { flex: 1, padding: 32, maxWidth: 960 },
  notice: { backgroundColor: "#111", border: "1px solid #facc15", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13 },
  h1: { margin: 0, fontSize: 24 },
  sub: { margin: "6px 0 18px", color: "#a1a1aa", fontSize: 13 },
  gridForm: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 18 },
  row: { display: "flex", gap: 10, flexWrap: "wrap" },
  input: { flex: 1, backgroundColor: "#141414", border: "1px solid #2e2e2e", borderRadius: 8, padding: "10px 12px", color: "#fff", fontSize: 13 },
  btn: { border: "none", borderRadius: 8, padding: "10px 16px", color: "#000", fontWeight: 700, cursor: "pointer" },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  item: { backgroundColor: "#0d0d0d", border: "1px solid #222", borderRadius: 10, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 },
  title: { fontSize: 14, fontWeight: 600 },
  subText: { fontSize: 12, color: "#71717a", marginTop: 3 },
  tag: { fontSize: 12, fontWeight: 600, backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 999, padding: "4px 10px" },
  empty: { color: "#71717a", border: "1px dashed #262626", borderRadius: 10, padding: 14, fontSize: 13 },
};
