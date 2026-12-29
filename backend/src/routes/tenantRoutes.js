const express = require("express");
let bcrypt;
try { bcrypt = require("bcryptjs"); } catch { bcrypt = require("bcrypt"); }
const Tenant = require("../models/Tenant");
const { getTenantDb, getTenantDbName } = require("../config/tenantDbManager");
const { generateCaptcha, verifyCaptcha } = require("../utils/captchaStore");

const router = express.Router();

function makeSlug(name) {
  return String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildTenantDbUri(dbName) {
  const base = process.env.MONGO_URI || "";
  if (!base) return `mongodb://127.0.0.1:27017/${dbName}`;
  if (base.includes("/?")) return base.replace("/?", `/${dbName}?`);
  const noQuery = base.split("?")[0];
  const query = base.includes("?") ? `?${base.split("?")[1]}` : "";
  const slashIdx = noQuery.indexOf("/", noQuery.indexOf("://") + 3);
  const rootUri = slashIdx > -1 ? noQuery.slice(0, slashIdx) : noQuery;
  return `${rootUri}/${dbName}${query}`;
}

router.get("/captcha", (req, res) => {
  const { id, code } = generateCaptcha();
  res.json({ success: true, captchaId: id, code });
});

router.post("/register", async (req, res, next) => {
  try {
    const { companyName, password, confirmPassword, primaryColor, captchaId, captchaInput } = req.body;

    if (!companyName || !password || !confirmPassword) {
      return res.status(400).json({ error: "Company name, password, and confirm password are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Company password must be at least 6 characters." });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }
    if (!verifyCaptcha(captchaId, captchaInput)) {
      return res.status(400).json({ error: "Invalid or expired captcha. Please try again." });
    }

    const subdomain = makeSlug(companyName);
    if (!subdomain) {
      return res.status(400).json({ error: "Enter a valid company name." });
    }

    const existing = await Tenant.findOne({ subdomain });
    if (existing) {
      return res.status(409).json({ error: "This company is already registered. Please use Company Login." });
    }

    const dbName = getTenantDbName(subdomain);
    const dbUri = buildTenantDbUri(dbName);
    const companyPasswordHash = await bcrypt.hash(password, 10);

    const tenant = await Tenant.create({
      name: companyName.trim(),
      subdomain,
      dbName,
      dbUri,
      companyPasswordHash,
      branding: {
        primaryColor: primaryColor || "#facc15",
        tagline: "Isolated multi-tenant workspace",
      },
    });

    await getTenantDb(subdomain);

    res.status(201).json({
      success: true,
      tenant: {
        id: tenant._id,
        name: tenant.name,
        subdomain: tenant.subdomain,
        dbName: tenant.dbName,
        branding: tenant.branding,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/verify-company", async (req, res, next) => {
  try {
    const { companyName, password } = req.body;
    if (!companyName || !password) {
      return res.status(400).json({ error: "Company name and password are required." });
    }

    const subdomain = makeSlug(companyName);
    const tenant = await Tenant.findOne({ subdomain });
    if (!tenant) {
      return res.status(404).json({ error: "Company not found. Please register first." });
    }

    if (tenant.lockUntil && tenant.lockUntil.getTime() > Date.now()) {
      const waitSeconds = Math.ceil((tenant.lockUntil.getTime() - Date.now()) / 1000);
      return res.status(429).json({
        error: `Too many wrong attempts. Locked for ${waitSeconds} seconds.`,
        lockedUntil: tenant.lockUntil,
        waitSeconds,
      });
    }

    const isMatch = await bcrypt.compare(password, tenant.companyPasswordHash);
    if (!isMatch) {
      tenant.failedAttempts = (tenant.failedAttempts || 0) + 1;
      if (tenant.failedAttempts >= 4) {
        tenant.failedAttempts = 0;
        tenant.lockUntil = new Date(Date.now() + 60 * 1000);
        await tenant.save();
        return res.status(429).json({
          error: "4 wrong attempts! Company login is locked for 60 seconds.",
          lockedUntil: tenant.lockUntil,
          waitSeconds: 60,
        });
      }
      await tenant.save();
      const left = 4 - tenant.failedAttempts;
      return res.status(401).json({
        error: `Invalid company password. ${left} attempt(s) left before 1-minute lock.`,
        attemptsLeft: left,
      });
    }

    tenant.failedAttempts = 0;
    tenant.lockUntil = null;
    await tenant.save();

    res.json({
      success: true,
      tenant: {
        id: tenant._id,
        name: tenant.name,
        subdomain: tenant.subdomain,
        dbName: tenant.dbName,
        branding: tenant.branding,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/by-subdomain/:subdomain", async (req, res, next) => {
  try {
    const subdomain = String(req.params.subdomain || "").toLowerCase().trim();
    const tenant = await Tenant.findOne({ subdomain }, { companyPasswordHash: 0 }).lean();
    if (!tenant) {
      return res.status(404).json({ error: "Workspace not found" });
    }
    res.json({ success: true, tenant });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
