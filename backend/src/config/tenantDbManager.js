const mongoose = require("mongoose");

const tenantConnections = new Map();

function sanitizeDbName(subdomain) {
  return `tenant_${subdomain.toLowerCase().replace(/[^a-z0-9_]/g, "_")}`;
}

function getTenantDb(subdomain) {
  if (!subdomain) {
    throw new Error("Subdomain is required to resolve a tenant database");
  }

  const dbName = sanitizeDbName(subdomain);

  if (tenantConnections.has(dbName)) {
    return tenantConnections.get(dbName);
  }

  const tenantDb = mongoose.connection.useDb(dbName, { useCache: true });
  tenantConnections.set(dbName, tenantDb);
  return tenantDb;
}

module.exports = { getTenantDb, sanitizeDbName };
