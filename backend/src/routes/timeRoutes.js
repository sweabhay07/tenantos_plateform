const express = require("express");
const resolveTenant = require("../middleware/resolveTenant");
const { verifyToken, requireRole } = require("../middleware/requireAuth");
const getTimeEntryModel = require("../models/TimeEntry");
const { logActivity } = require("../utils/activityLogger");

const router = express.Router();
router.use(resolveTenant, verifyToken);

router.get("/me", async (req, res, next) => {
  try {
    const TimeEntry = getTimeEntryModel(req.tenantDb);
    const entries = await TimeEntry.find({ userId: req.user.userId })
      .sort({ clockIn: -1 })
      .limit(30)
      .lean();
    const active = entries.find((e) => !e.clockOut) || null;
    res.json({ success: true, active, entries });
  } catch (err) {
    next(err);
  }
});

router.post("/clock-in", async (req, res, next) => {
  try {
    const TimeEntry = getTimeEntryModel(req.tenantDb);
    const existing = await TimeEntry.findOne({ userId: req.user.userId, clockOut: null });
    if (existing) {
      return res.status(400).json({ error: "Already clocked in" });
    }
    const note = (req.body?.note || "General work").trim();
    const entry = await TimeEntry.create({
      userId: req.user.userId,
      userName: req.user.name || req.user.email,
      userEmail: req.user.email,
      note,
      clockIn: new Date(),
    });

    await logActivity(req.tenantDb, {
      user: req.user,
      action: "CLOCK_IN",
      details: `Started work: ${note}`,
      target: entry._id.toString(),
    });

    res.status(201).json({ success: true, entry });
  } catch (err) {
    next(err);
  }
});

router.post("/clock-out", async (req, res, next) => {
  try {
    const TimeEntry = getTimeEntryModel(req.tenantDb);
    const active = await TimeEntry.findOne({ userId: req.user.userId, clockOut: null });
    if (!active) {
      return res.status(400).json({ error: "No active clock-in found" });
    }
    active.clockOut = new Date();
    active.durationMinutes = Math.max(1, Math.round((active.clockOut - active.clockIn) / 60000));
    await active.save();

    await logActivity(req.tenantDb, {
      user: req.user,
      action: "CLOCK_OUT",
      details: `Finished work (${active.durationMinutes} min): ${active.note}`,
      target: active._id.toString(),
    });

    res.json({ success: true, entry: active });
  } catch (err) {
    next(err);
  }
});

router.get("/team", requireRole("Admin", "Manager"), async (req, res, next) => {
  try {
    const TimeEntry = getTimeEntryModel(req.tenantDb);
    const entries = await TimeEntry.find().sort({ clockIn: -1 }).limit(100).lean();
    res.json({ success: true, entries });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
