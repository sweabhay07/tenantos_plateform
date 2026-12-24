const BASE = process.env.API_URL || "http://localhost:3000";
async function req(p, o = {}) {
  const r = await fetch(`${BASE}${p}`, o);
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
(async () => {
  const cur = await req("/api/tenants/current", { headers: { "x-tenant-subdomain": "company-a" } });
  if (cur.data?.tenant?.dbUri) throw new Error("FAIL: dbUri leaked!");
  console.log("1) dbUri omitted PASS:", cur.status);
  const unk = await req("/api/tenants/current", { headers: { "x-tenant-subdomain": "does-not-exist" } });
  console.log("2) unknown tenant STATUS:", unk.status);
  const noAuth = await req("/api/tasks", { headers: { "x-tenant-subdomain": "company-a" } });
  if (noAuth.status !== 401) throw new Error(`Expected 401, got ${noAuth.status}`);
  console.log("3) /api/tasks auth block PASS:", noAuth.status);
})();
