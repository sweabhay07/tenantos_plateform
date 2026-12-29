const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: { type: String, enum: ["Todo", "In Progress", "Done"], default: "Todo" },
    assignedToId: { type: String, default: "" },
    assignedToName: { type: String, default: "" },
    assignedToEmail: { type: String, default: "" },
    createdByName: { type: String, default: "" },
    createdByEmail: { type: String, default: "" },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = function getTaskModel(tenantDb) {
  return tenantDb.models.Task || tenantDb.model("Task", taskSchema);
};
