const express = require("express");
const jwt = require("jsonwebtoken");
const resolveTenant = require("../middleware/resolveTenant");
const { getTaskModel } = require("../models/Task");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "tenantos_dev_secret_key_change_in_prod";

function requireTenantAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authorization token missing" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.subdomain !== req.tenant.subdomain) {
      return res.status(403).json({ error: "Token does not belong to this workspace" });
    }
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

router.use(resolveTenant, requireTenantAuth);

router.get("/", async (req, res, next) => {
  try {
    const Task = getTaskModel(req.tenantDb);
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json({ success: true, dbName: req.tenantDbName, tasks });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, status } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ error: "Title is required" });
    const Task = getTaskModel(req.tenantDb);
    const task = await Task.create({
      title: title.trim(),
      status: status || "todo",
      createdBy: req.user?.email || "",
    });
    res.status(201).json({ success: true, task });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const Task = getTaskModel(req.tenantDb);
    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title.trim();
    if (req.body.status !== undefined) updates.status = req.body.status;
    const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!task) return res.status(404).json({ error: "Task not found" });
    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const Task = getTaskModel(req.tenantDb);
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });
    res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
