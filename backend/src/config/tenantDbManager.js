const mongoose = require("mongoose");

const MAX_CACHED_DBS = Number(process.env.MAX_TENANT_DB_CONNECTIONS || 50);
const tenantConnections = new Map();

function sanitizeSubdomain(subdomain) {
  return String(subdomain || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, "_");
}

function getTenantDbName(subdomain) {
  return `tenant_${sanitizeSubdomain(subdomain)}`;
}

function touchConnection(dbName, conn) {
  tenantConnections.delete(dbName);
  tenantConnections.set(dbName, conn);
}

async function evictIfNeeded() {
  while (tenantConnections.size > MAX_CACHED_DBS) {
    const oldestKey = tenantConnections.keys().next().value;
    const oldestConn = tenantConnections.get(oldestKey);
    tenantConnections.delete(oldestKey);
    if (oldestConn && oldestConn.readyState !== 0) {
      try {
        await oldestConn.close();
      } catch {}
    }
  }
}

async function getTenantDb(subdomain) {
  const clean = sanitizeSubdomain(subdomain);
  if (!clean) {
    throw new Error("Invalid tenant subdomain");
  }

  const dbName = getTenantDbName(clean);
  const existing = tenantConnections.get(dbName);
  if (existing && existing.readyState === 1) {
    touchConnection(dbName, existing);
    return existing;
  }

  const baseUri = process.env.MONGO_URI;
  if (!baseUri) {
    throw new Error("MONGO_URI is not configured");
  }

  const conn = await mongoose.createConnection(baseUri, {
    dbName,
    maxPoolSize: 5,
    minPoolSize: 0,
  }).asPromise();

  tenantConnections.set(dbName, conn);
  await evictIfNeeded();
  return conn;
}

module.exports = {
  getTenantDb,
  getTenantDbName,
  sanitizeSubdomain,
};
