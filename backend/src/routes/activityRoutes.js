const express = require("express");
const resolveTenant = require("../middleware/resolveTenant");
const { verifyToken, requireRole } = require("../middleware/requireAuth");
const getActivityLogModel = require("../models/ActivityLog");

const router = express.Router();

router.use(resolveTenant, verifyToken, requireRole("Admin"));

router.get("/", async (req, res, next) => {
  try {
    const ActivityLog = getActivityLogModel(req.tenantDb);
    const logs = await ActivityLog.find()
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
