const getActivityLogModel = require("../models/ActivityLog");

async function logActivity(tenantDb, { user, action, details = "", target = "" }) {
  try {
    if (!tenantDb) return;
    const ActivityLog = getActivityLogModel(tenantDb);
    await ActivityLog.create({
      actorId: user?.userId || user?.id || user?._id?.toString() || "system",
      actorName: user?.name || user?.email || "System",
      actorEmail: user?.email || "system@tenantos.local",
      actorRole: user?.role || "System",
      action,
      details,
      target,
    });
  } catch (err) {
    console.error("[ACTIVITY LOG ERROR]", err.message);
  }
}

module.exports = { logActivity };
