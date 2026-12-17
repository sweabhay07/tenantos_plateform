const Tenant = require("../models/Tenant");
const { getTenantDb, sanitizeDbName } = require("../config/tenantDbManager");

async function resolveTenant(req, res, next) {
  try {
    const headerSubdomain = req.headers["x-tenant-subdomain"];
    const hostHeader = (req.headers.host || "").split(":")[0].toLowerCase();
    const hostParts = hostHeader.split(".");

    let subdomain = headerSubdomain ? headerSubdomain.trim().toLowerCase() : null;

    if (!subdomain) {
      if (hostHeader.endsWith("localhost") && hostParts.length > 1 && hostParts[0] !== "www") {
        subdomain = hostParts[0];
      } else if (!hostHeader.endsWith("localhost") && hostParts.length > 2 && hostParts[0] !== "www") {
        subdomain = hostParts[0];
      }
    }

    if (!subdomain) {
      return res.status(400).json({ error: "Subdomain not found in request" });
    }

    const tenant = await Tenant.findOne({ subdomain });
    if (!tenant) {
      return res.status(404).json({ error: `Tenant '${subdomain}' not found` });
    }

    req.tenant = tenant;
    req.tenantDbName = sanitizeDbName(tenant.subdomain);
    req.tenantDb = getTenantDb(tenant.subdomain);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = resolveTenant;
