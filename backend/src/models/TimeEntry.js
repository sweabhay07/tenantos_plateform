const mongoose = require("mongoose");

const timeEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    note: { type: String, default: "General work" },
    clockIn: { type: Date, required: true, default: Date.now },
    clockOut: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = function getTimeEntryModel(tenantDb) {
  return tenantDb.models.TimeEntry || tenantDb.model("TimeEntry", timeEntrySchema);
};
