import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function EmployeePortal({ tenant, user, onLogout }) {
  const accent = tenant?.branding?.primaryColor || "#facc15";
  const token = localStorage.getItem("tenantos_token") || "";
  const headers = {
    "Content-Type": "application/json",
    "x-tenant-subdomain": tenant.subdomain,
    Authorization: `Bearer ${token}`,
  };

  const [tab, setTab] = useState("tasks");
  const [tasks, setTasks] = useState([]);
  const [activeEntry, setActiveEntry] = useState(null);
  const [entries, setEntries] = useState([]);
  const [note, setNote] = useState("");

  const loadAll = async () => {
    try {
      const [tRes, mRes] = await Promise.all([
        fetch(`${API_BASE}/api/tasks`, { headers }),
        fetch(`${API_BASE}/api/time/me`, { headers }),
      ]);
      if (tRes.ok) setTasks((await tRes.json()).tasks || []);
      if (mRes.ok) {
        const d = await mRes.json();
        setActiveEntry(d.active || null);
        setEntries(d.entries || []);
      }
    } catch {}
  };

  useEffect(() => {
    loadAll();
  }, [tenant.subdomain]);

  const updateStatus = async (id, status) => {
    await fetch(`${API_BASE}/api/tasks/${id}/status`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const clockIn = async () => {
    const res = await fetch(`${API_BASE}/api/time/clock-in`, {
      method: "POST",
      headers,
      body: JSON.stringify({ note: note || "Employee work" }),
    });
    if (res.ok) { setNote(""); loadAll(); }
  };

  const clockOut = async () => {
    const res = await fetch(`${API_BASE}/api/time/clock-out`, { method: "POST", headers });
    if (res.ok) loadAll();
  };

  return (
    <div style={s.page}>
      <aside style={s.sidebar}>
        <div>
          <div style={s.brand}>{tenant.name}</div>
          <div style={s.badge}>/employee · Employee Portal</div>
          <div style={s.nav}>
            <button onClick={() => setTab("tasks")} style={{ ...s.navBtn, backgroundColor: tab === "tasks" ? accent : "transparent", color: tab === "tasks" ? "#000" : "#d4d4d8" }}>My Tasks</button>
            <button onClick={() => setTab("time")} style={{ ...s.navBtn, backgroundColor: tab === "time" ? accent : "transparent", color: tab === "time" ? "#000" : "#d4d4d8" }}>My Clock In / Out</button>
          </div>
        </div>
        <div style={s.foot}>
          <div style={s.user}>{user.name || user.email}</div>
          <button onClick={onLogout} style={s.logout}>Logout</button>
        </div>
      </aside>

      <main style={s.main}>
        {tab === "tasks" && (
          <section>
            <h1 style={s.h1}>My Assigned Tasks</h1>
            <div style={s.list}>
              {tasks.length === 0 ? (
                <div style={s.empty}>Abhi aapko koi task assign nahi hua hai.</div>
              ) : (
                tasks.map((t) => (
                  <div key={t._id} style={s.item}>
                    <div>
                      <div style={s.title}>{t.title}</div>
                      {t.description && <div style={s.subText}>{t.description}</div>}
                    </div>
                    <select value={t.status} onChange={(e) => updateStatus(t._id, e.target.value)} style={s.select}>
                      <option value="Todo">Todo</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "time" && (
          <section>
            <h1 style={s.h1}>My Work Hours</h1>
            <div style={s.row}>
              <input style={s.input} placeholder="What are you working on?" value={note} onChange={(e) => setNote(e.target.value)} disabled={Boolean(activeEntry)} />
              {activeEntry ? (
                <button onClick={clockOut} style={{ ...s.btn, backgroundColor: "#ef4444", color: "#fff" }}>Clock Out</button>
              ) : (
                <button onClick={clockIn} style={{ ...s.btn, backgroundColor: accent }}>Clock In</button>
              )}
            </div>
            <div style={s.list}>
              {entries.map((e) => (
                <div key={e._id} style={s.item}>
                  <div>
                    <div style={s.title}>{e.note}</div>
                    <div style={s.subText}>{new Date(e.clockIn).toLocaleString()}</div>
                  </div>
                  <span style={s.tag}>{e.clockOut ? `${e.durationMinutes} min` : "Live"}</span>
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
  h1: { margin: "0 0 18px", fontSize: 24 },
  row: { display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" },
  input: { flex: 1, backgroundColor: "#141414", border: "1px solid #2e2e2e", borderRadius: 8, padding: "10px 12px", color: "#fff", fontSize: 13 },
  select: { backgroundColor: "#141414", border: "1px solid #2e2e2e", borderRadius: 8, padding: "8px 10px", color: "#fff", fontSize: 13 },
  btn: { border: "none", borderRadius: 8, padding: "10px 16px", color: "#000", fontWeight: 700, cursor: "pointer" },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  item: { backgroundColor: "#0d0d0d", border: "1px solid #222", borderRadius: 10, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 },
  title: { fontSize: 14, fontWeight: 600 },
  subText: { fontSize: 12, color: "#71717a", marginTop: 3 },
  tag: { fontSize: 12, fontWeight: 600, backgroundColor: "#161616", border: "1px solid #2e2e2e", borderRadius: 999, padding: "4px 10px" },
  empty: { color: "#71717a", border: "1px dashed #262626", borderRadius: 10, padding: 14, fontSize: 13 },
};
