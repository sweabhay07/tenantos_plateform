const express = require("express");
let bcrypt;
try { bcrypt = require("bcryptjs"); } catch { bcrypt = require("bcrypt"); }
const resolveTenant = require("../middleware/resolveTenant");
const { verifyToken, requireRole } = require("../middleware/requireAuth");
const getTenantUserModel = require("../models/TenantUser");
const { logActivity } = require("../utils/activityLogger");
const { sendEmail } = require("../utils/emailService");

const router = express.Router();

router.use(resolveTenant, verifyToken, requireRole("Admin", "Manager"));

router.get("/", async (req, res, next) => {
  try {
    const User = getTenantUserModel(req.tenantDb);
    const filter = req.user.role === "Manager" ? { role: "Viewer" } : {};
    const users = await User.find(filter, { passwordHash: 0 })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { name, email, password, role = "Viewer" } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const allowed = ["Admin", "Manager", "Viewer"];
    if (!allowed.includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    if (req.user.role === "Manager" && role !== "Viewer") {
      return res.status(403).json({ error: "Managers can only create Employee accounts" });
    }

    const User = getTenantUserModel(req.tenantDb);
    const cleanEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: cleanEmail })) {
      return res.status(409).json({ error: "User already exists in this workspace" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role,
    });

    await logActivity(req.tenantDb, {
      user: req.user,
      action: "USER_CREATED",
      details: `${req.user.role} created ${role} account for ${user.name} (${user.email})`,
      target: user.email,
    });

    await sendEmail({
      to: user.email,
      subject: `Your Account Credentials - ${req.tenant.name}`,
      text: `Hi ${user.name}, your ${user.role} account for ${req.tenant.name} is ready. Login at http://${req.tenant.subdomain}.localhost:5173 using email ${user.email}.`,
    });

    res.status(201).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      credentials: { email: user.email, password },
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireRole("Admin"), async (req, res, next) => {
  try {
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ error: "You cannot delete your own Admin account" });
    }
    const User = getTenantUserModel(req.tenantDb);
    const removed = await User.findByIdAndDelete(req.params.id);
    if (removed) {
      await logActivity(req.tenantDb, {
        user: req.user,
        action: "USER_DELETED",
        details: `Removed ${removed.role} account: ${removed.name} (${removed.email})`,
        target: removed.email,
      });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
