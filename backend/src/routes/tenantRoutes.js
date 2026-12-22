const express = require("express");
const Tenant = require("../models/Tenant");
const resolveTenant = require("../middleware/resolveTenant");

const router = express.Router();

router.post("/seed", async (req, res, next) => {
  try {
    const tenants = [
      {
        subdomain: "company-a",
        name: "Company A",
        dbUri: process.env.MONGO_URI,
        branding: {
          primaryColor: "#2563eb",
          accentColor: "#dbeafe",
          tagline: "Company A Operations Workspace",
          logoUrl: "",
        },
        isActive: true,
      },
      {
        subdomain: "company-b",
        name: "Company B",
        dbUri: process.env.MONGO_URI,
        branding: {
          primaryColor: "#059669",
          accentColor: "#d1fae5",
          tagline: "Company B Team Workspace",
          logoUrl: "",
        },
        isActive: true,
      },
    ];

    for (const t of tenants) {
      await Tenant.findOneAndUpdate(
        { subdomain: t.subdomain },
        { $set: t },
        { upsert: true, new: true }
      );
    }

    res.json({ success: true, message: "Tenants seeded successfully with branding" });
  } catch (err) {
    next(err);
  }
});

router.get("/current", resolveTenant, (req, res) => {
  const raw = req.tenant?.toObject ? req.tenant.toObject() : req.tenant;
  const { dbUri, ...safeTenant } = raw || {};
  res.json({
    success: true,
    tenant: safeTenant,
    dbName: req.tenantDbName,
  });
});

module.exports = router;
