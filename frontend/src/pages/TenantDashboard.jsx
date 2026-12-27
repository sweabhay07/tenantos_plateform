import { useEffect, useState } from "react";

export default function TenantDashboard({ tenant, subdomain, user, onLogout }) {
  const color = tenant?.branding?.primaryColor || "#facc15";
  const dbName = `tenant_${(tenant?.subdomain || subdomain).replace(/[^a-z0-9_]/gi, "_")}`;
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [err, setErr] = useState("");
  const token = localStorage.getItem("tenantos_token") || "";
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}`, "x-tenant-subdomain": subdomain };

  const loadTasks = async () => {
    try {
      const res = await fetch("http://localhost:3000/api/tasks", { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load tasks");
      setTasks(data.tasks || []);
    } catch (e) { setErr(e.message); }
  };

  useEffect(() => { loadTasks(); }, [subdomain]);

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setErr("");
    const res = await fetch("http://localhost:3000/api/tasks", { method: "POST", headers, body: JSON.stringify({ title }) });
    const data = await res.json();
    if (res.ok && data.task) { setTasks((prev) => [data.task, ...prev]); setTitle(""); }
    else setErr(data.error || "Could not add task");
  };

  const toggleTask = async (task) => {
    const next = task.status === "done" ? "todo" : "done";
    const res = await fetch(`http://localhost:3000/api/tasks/${task._id}`, { method: "PATCH", headers, body: JSON.stringify({ status: next }) });
    const data = await res.json();
    if (res.ok && data.task) setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
  };

  const delTask = async (id) => {
    const res = await fetch(`http://localhost:3000/api/tasks/${id}`, { method: "DELETE", headers });
    if (res.ok) setTasks((prev) => prev.filter((t) => t._id !== id));
  };

  return (
    <div style={s.page}>
      <header style={s.header}>
        <div style={s.brand}><span style={{ ...s.dot, backgroundColor: color }} /><span style={s.logo}>TenantOS</span><span style={s.sep}>/</span><span style={s.ws}>{tenant?.name || subdomain.toUpperCase()}</span></div>
        <div style={s.right}><span style={s.email}>{user?.email}</span><button onClick={onLogout} style={s.logout}>Logout</button></div>
      </header>
      <main style={s.main}>
        <h1 style={s.title}>Workspace Overview</h1>
        <p style={s.sub}>Isolated to <strong>{dbName}</strong>.</p>
        <div style={s.grid}>
          <div style={s.card}><span style={s.label}>Tenant</span><strong style={s.val}>{tenant?.subdomain || subdomain}</strong></div>
          <div style={s.card}><span style={s.label}>Database</span><strong style={s.val}>{dbName}</strong></div>
          <div style={s.card}><span style={s.label}>Tasks</span><strong style={{ ...s.val, color }}>{tasks.length}</strong></div>
        </div>
        <section style={s.section}>
          <form onSubmit={addTask} style={s.form}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a workspace task..." style={s.input} />
            <button type="submit" style={{ ...s.btn, backgroundColor: color }}>Add</button>
          </form>
          {err && <p style={s.err}>{err}</p>}
          <div style={s.list}>
            {tasks.length === 0 ? <p style={s.empty}>No tasks yet in {dbName}.</p> : tasks.map((t) => (
              <div key={t._id} style={s.row}>
                <button onClick={() => toggleTask(t)} style={{ ...s.check, color: t.status === "done" ? "#34d399" : "#9ca3af" }}>{t.status === "done" ? "✓" : "○"}</button>
                <span style={{ ...s.tTitle, textDecoration: t.status === "done" ? "line-through" : "none", color: t.status === "done" ? "#71717a" : "#f4f4f5" }}>{t.title}</span>
                <button onClick={() => delTask(t._id)} style={s.del}>Delete</button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

const s = {
  page: { minHeight: "100vh", background: "#14161a", color: "#f4f4f5", padding: "24px 32px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "20px", borderBottom: "1px solid rgba(255,255,255,0.08)", marginBottom: "32px", flexWrap: "wrap", gap: "12px" },
  brand: { display: "flex", alignItems: "center", gap: "10px" },
  dot: { width: "8px", height: "8px", borderRadius: "999px" },
  logo: { fontSize: "16px", fontWeight: 600, color: "#fafafa" },
  sep: { color: "#52525b" },
  ws: { fontSize: "15px", color: "#d4d4d8", fontWeight: 500 },
  right: { display: "flex", alignItems: "center", gap: "14px" },
  email: { fontSize: "13px", color: "#9ca3af" },
  logout: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "#fafafa", padding: "7px 14px", borderRadius: "8px", fontSize: "12.5px", cursor: "pointer" },
  main: { maxWidth: "900px", margin: "0 auto" },
  title: { margin: "0 0 8px", fontSize: "28px", fontWeight: 600, letterSpacing: "-0.02em" },
  sub: { margin: "0 0 24px", fontSize: "14px", color: "#9ca3af" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "28px" },
  card: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "8px" },
  label: { fontSize: "12px", color: "#71717a", textTransform: "uppercase", letterSpacing: "0.06em" },
  val: { fontSize: "16px", color: "#fafafa", fontFamily: "ui-monospace, monospace" },
  section: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "20px" },
  form: { display: "flex", gap: "10px", marginBottom: "14px" },
  input: { flex: 1, background: "#0f1115", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", padding: "10px 12px", color: "#f4f4f5", fontSize: "14px" },
  btn: { border: "none", borderRadius: "8px", padding: "0 18px", fontWeight: 600, color: "#111827", cursor: "pointer" },
  err: { color: "#f87171", fontSize: "13px", margin: "0 0 10px" },
  list: { display: "flex", flexDirection: "column", gap: "8px" },
  empty: { color: "#71717a", fontSize: "13.5px", margin: "8px 0 0" },
  row: { display: "flex", alignItems: "center", gap: "12px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "10px 12px" },
  check: { background: "transparent", border: "none", fontSize: "16px", cursor: "pointer", padding: 0 },
  tTitle: { flex: 1, fontSize: "14px" },
  del: { background: "transparent", border: "1px solid rgba(248,113,113,0.35)", color: "#f87171", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", cursor: "pointer" },
};
