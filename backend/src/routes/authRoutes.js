const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
let bcrypt;
try { bcrypt = require("bcryptjs"); } catch { bcrypt = require("bcrypt"); }
const resolveTenant = require("../middleware/resolveTenant");
const { verifyToken } = require("../middleware/requireAuth");
const getTenantUserModel = require("../models/TenantUser");
const { sendEmail } = require("../utils/emailService");
const { logActivity } = require("../utils/activityLogger");
const { verifyCaptcha } = require("../utils/captchaStore");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

// In-memory fallback map per tenant+email (alongside DB update on passwordHash)
const resetCodes = new Map();

function signToken(user, tenant) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: tenant._id.toString(),
      subdomain: tenant.subdomain,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.get("/role-status", resolveTenant, async (req, res, next) => {
  try {
    const User = getTenantUserModel(req.tenantDb);
    const [adminCount, managerCount, employeeCount] = await Promise.all([
      User.countDocuments({ role: "Admin" }),
      User.countDocuments({ role: "Manager" }),
      User.countDocuments({ role: "Viewer" }),
    ]);
    res.json({
      success: true,
      counts: { Admin: adminCount, Manager: managerCount, Viewer: employeeCount },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/register", resolveTenant, async (req, res, next) => {
  try {
    const { name, email, password, role, captchaId, captchaInput } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "Name, email, password, and role are required." });
    }
    if (!["Admin", "Manager", "Viewer"].includes(role)) {
      return res.status(400).json({ error: "Invalid role." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    if (!verifyCaptcha(captchaId, captchaInput)) {
      return res.status(400).json({ error: "Invalid or expired captcha." });
    }

    const User = getTenantUserModel(req.tenantDb);
    if (role === "Admin" && (await User.countDocuments({ role: "Admin" })) > 0) {
      return res.status(403).json({ error: "Admin is already registered for this company. Please login." });
    }

    const cleanEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: cleanEmail })) {
      return res.status(409).json({ error: "This email is already registered in this company." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role,
    });

    await logActivity(req.tenantDb, {
      user: { userId: user._id.toString(), name: user.name, email: user.email, role: user.role },
      action: "USER_REGISTERED",
      details: `${role === "Viewer" ? "Employee" : role} registered: ${user.name} (${user.email})`,
      target: user.email,
    });

    await sendEmail({
      to: user.email,
      subject: `Registration Confirmed - ${req.tenant.name}`,
      text: `Hi ${user.name}, you are successfully registered as ${role === "Viewer" ? "Employee" : role} in ${req.tenant.name}.`,
    });

    const token = signToken(user, req.tenant);
    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", resolveTenant, async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const User = getTenantUserModel(req.tenantDb);
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password for this company." });
    }
    if (role && user.role !== role) {
      return res.status(403).json({ error: "This account is not registered under this role." });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password for this company." });
    }

    await logActivity(req.tenantDb, {
      user: { userId: user._id.toString(), name: user.name, email: user.email, role: user.role },
      action: "LOGIN",
      details: `${user.role === "Viewer" ? "Employee" : user.role} signed in`,
      target: req.tenant.subdomain,
    });

    await sendEmail({
      to: user.email,
      subject: `Login Alert - ${req.tenant.name}`,
      text: `Hi ${user.name}, a login was detected in ${req.tenant.name} at ${new Date().toLocaleString("en-IN")}.`,
    });

    const token = signToken(user, req.tenant);
    res.json({
      success: true,
      dbName: req.tenantDbName,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/forgot-password", resolveTenant, async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required." });

    const cleanEmail = email.toLowerCase().trim();
    const User = getTenantUserModel(req.tenantDb);
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ error: "No account found with this email in this company." });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const key = `${req.tenant.subdomain}:${cleanEmail}`;
    resetCodes.set(key, { code, expiresAt: Date.now() + 10 * 60 * 1000 });

    await sendEmail({
      to: user.email,
      subject: `Password Reset Code - ${req.tenant.name}`,
      text: `Hi ${user.name}, your password reset code for ${req.tenant.name} is: ${code} (valid for 10 minutes).`,
    });

    await logActivity(req.tenantDb, {
      user: { userId: user._id.toString(), name: user.name, email: user.email, role: user.role },
      action: "PASSWORD_RESET_REQUESTED",
      details: `Reset code sent to ${user.email}`,
      target: user.email,
    });

    res.json({
      success: true,
      message: `Reset code sent to ${user.email}. Check your inbox.`,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/reset-password", resolveTenant, async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: "Email, reset code, and new password are required." });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }

    const cleanEmail = email.toLowerCase().trim();
    const key = `${req.tenant.subdomain}:${cleanEmail}`;
    const record = resetCodes.get(key);
    if (!record || record.code !== String(code).trim() || Date.now() > record.expiresAt) {
      return res.status(400).json({ error: "Invalid or expired reset code." });
    }

    const User = getTenantUserModel(req.tenantDb);
    const user = await User.findOne({ email: cleanEmail });
    if (!user) return res.status(404).json({ error: "Account not found." });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    resetCodes.delete(key);

    await logActivity(req.tenantDb, {
      user: { userId: user._id.toString(), name: user.name, email: user.email, role: user.role },
      action: "PASSWORD_CHANGED",
      details: `Password updated via reset code for ${user.email}`,
      target: user.email,
    });

    res.json({ success: true, message: "Password updated in database! You can login now." });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", resolveTenant, verifyToken, async (req, res) => {
  await logActivity(req.tenantDb, {
    user: req.user,
    action: "LOGOUT",
    details: `${req.user.role === "Viewer" ? "Employee" : req.user.role} signed out`,
    target: req.tenant.subdomain,
  });
  res.json({ success: true });
});

router.get("/me", resolveTenant, verifyToken, (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = router;
