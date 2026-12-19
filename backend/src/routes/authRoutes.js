const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const resolveTenant = require("../middleware/resolveTenant");
const getTenantUserModel = require("../models/TenantUser");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "tenantos_dev_secret_key_change_in_prod";

function signToken(user, tenant) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      tenantId: tenant._id.toString(),
      subdomain: tenant.subdomain,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", resolveTenant, async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

    const User = getTenantUserModel(req.tenantDb);
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: "User already exists in this workspace" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const allowedRoles = ["Admin", "Manager", "Viewer"];
    const userRole = allowedRoles.includes(role) ? role : "Admin";

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: userRole,
    });

    const token = signToken(user, req.tenant);
    res.status(201).json({
      success: true,
      dbName: req.tenantDbName,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", resolveTenant, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const User = getTenantUserModel(req.tenantDb);
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password for this workspace" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password for this workspace" });
    }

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

router.get("/me", resolveTenant, async (req, res) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Authorization token missing" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.subdomain !== req.tenant.subdomain) {
      return res.status(403).json({ error: "Token does not belong to this workspace" });
    }
    res.json({ success: true, user: payload });
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});

module.exports = router;
