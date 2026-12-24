const BASE = process.env.API_URL || "http://localhost:3000";

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

(async () => {
  console.log("1) Checking /api/tenants/current hides dbUri...");
  const cur = await req("/api/tenants/current", { headers: { "x-tenant-subdomain": "company-a" } });
  if (cur.data?.tenant?.dbUri) throw new Error("FAIL: dbUri leaked!");
  console.log("   PASS:", cur.status, "dbUri omitted");

  console.log("2) Checking unknown tenant returns 404...");
  const unk = await req("/api/tenants/current", { headers: { "x-tenant-subdomain": "does-not-exist" } });
  console.log("   STATUS:", unk.status);

  console.log("3) Checking /api/tasks rejects missing token...");
  const noAuth = await req("/api/tasks", { headers: { "x-tenant-subdomain": "company-a" } });
  if (noAuth.status !== 401) throw new Error(`Expected 401, got ${noAuth.status}`);
  console.log("   PASS:", noAuth.status, "unauthorized blocked");

  console.log("Done. Start backend and run: node backend/scripts/testIsolation.js");
})();
