const Tenant = require("../models/Tenant");
const { getTenantDb, getTenantDbName, sanitizeSubdomain } = require("../config/tenantDbManager");

module.exports = async function resolveTenant(req, res, next) {
  try {
    const headerSub = req.headers["x-tenant-subdomain"];
    const host = req.headers.host || "";
    const hostSub = host.includes(".localhost") ? host.split(".localhost")[0] : "";
    const rawSub = String(headerSub || hostSub || "").toLowerCase().trim();
    const subdomain = sanitizeSubdomain(rawSub);

    if (!subdomain) {
      return res.status(400).json({ error: "Tenant subdomain is required." });
    }

    const tenant = await Tenant.findOne({ subdomain }).lean();
    if (!tenant) {
      return res.status(404).json({ error: "Workspace not found." });
    }

    req.tenant = tenant;
    req.tenantDbName = tenant.dbName || getTenantDbName(subdomain);
    req.tenantDb = await getTenantDb(subdomain);
    next();
  } catch (err) {
    next(err);
  }
};
