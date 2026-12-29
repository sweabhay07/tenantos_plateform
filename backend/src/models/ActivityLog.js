const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, default: "system" },
    actorName: { type: String, required: true },
    actorEmail: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    details: { type: String, default: "" },
    target: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = function getActivityLogModel(tenantDb) {
  return (
    tenantDb.models.ActivityLog ||
    tenantDb.model("ActivityLog", activityLogSchema)
  );
};
