const express = require("express");
const resolveTenant = require("../middleware/resolveTenant");
const { verifyToken, requireRole } = require("../middleware/requireAuth");
const getTaskModel = require("../models/Task");
const getTimeEntryModel = require("../models/TimeEntry");
const getTenantUserModel = require("../models/TenantUser");
const { logActivity } = require("../utils/activityLogger");

const router = express.Router();
router.use(resolveTenant, verifyToken);

router.get("/", async (req, res, next) => {
  try {
    const Task = getTaskModel(req.tenantDb);
    const query =
      req.user.role === "Viewer"
        ? { assignedToEmail: req.user.email.toLowerCase().trim() }
        : {};
    const tasks = await Task.find(query).sort({ createdAt: -1 }).lean();
    res.json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
});

router.post("/", requireRole("Admin", "Manager"), async (req, res, next) => {
  try {
    const { title, description = "", assignedToEmail = "" } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: "Task title is required" });
    }

    let assignee = { id: "", name: "", email: "" };
    if (assignedToEmail) {
      const User = getTenantUserModel(req.tenantDb);
      const found = await User.findOne({ email: assignedToEmail.toLowerCase().trim() }).lean();
      if (!found) {
        return res.status(404).json({ error: "Assigned user not found in this company" });
      }
      assignee = { id: found._id.toString(), name: found.name, email: found.email };
    }

    const Task = getTaskModel(req.tenantDb);
    const task = await Task.create({
      title: title.trim(),
      description: String(description).trim(),
      status: "Todo",
      assignedToId: assignee.id,
      assignedToName: assignee.name,
      assignedToEmail: assignee.email,
      createdByName: req.user.name || req.user.email,
      createdByEmail: req.user.email,
    });

    await logActivity(req.tenantDb, {
      user: req.user,
      action: "TASK_CREATED",
      details: `Created task "${task.title}"${assignee.email ? ` assigned to ${assignee.email}` : ""}`,
      target: task._id.toString(),
    });

    res.status(201).json({ success: true, task });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["Todo", "In Progress", "Done"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const Task = getTaskModel(req.tenantDb);
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    if (req.user.role === "Viewer" && task.assignedToEmail !== req.user.email.toLowerCase().trim()) {
      return res.status(403).json({ error: "You can only update your own assigned tasks" });
    }

    task.status = status;
    task.completedAt = status === "Done" ? new Date() : null;
    await task.save();

    await logActivity(req.tenantDb, {
      user: req.user,
      action: "TASK_UPDATED",
      details: `Marked "${task.title}" as ${status}`,
      target: task._id.toString(),
    });

    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
});

router.get("/employee-report", requireRole("Admin", "Manager"), async (req, res, next) => {
  try {
    const User = getTenantUserModel(req.tenantDb);
    const Task = getTaskModel(req.tenantDb);
    const TimeEntry = getTimeEntryModel(req.tenantDb);

    const [employees, tasks, entries] = await Promise.all([
      User.find({ role: "Viewer" }, { passwordHash: 0 }).lean(),
      Task.find().lean(),
      TimeEntry.find().lean(),
    ]);

    const report = employees.map((emp) => {
      const empEmail = emp.email.toLowerCase().trim();
      const empTasks = tasks.filter((t) => t.assignedToEmail === empEmail);
      const doneTasks = empTasks.filter((t) => t.status === "Done").length;
      const empLogs = entries.filter((e) => (e.userEmail || "").toLowerCase().trim() === empEmail);
      const totalMinutes = empLogs.reduce((sum, e) => sum + (e.durationMinutes || 0), 0);
      const activeSession = empLogs.find((e) => !e.clockOut) || null;

      return {
        id: emp._id,
        name: emp.name,
        email: emp.email,
        totalTasks: empTasks.length,
        doneTasks,
        totalMinutes,
        isWorking: Boolean(activeSession),
        currentNote: activeSession?.note || "",
      };
    });

    res.json({ success: true, report });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
