const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    status: { type: String, enum: ["todo", "in_progress", "done"], default: "todo" },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);

function getTaskModel(tenantDb) {
  return tenantDb.models.Task || tenantDb.model("Task", taskSchema);
}

module.exports = { getTaskModel };
