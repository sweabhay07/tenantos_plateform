const express = require("express");
const crypto = require("crypto");
const { getTenantModels } = require("../models/TenantCollections");

const router = express.Router();

const ALLOWED_FIELDS = ["AI", "ML", "Database", "Web Dev", "Backend", "System Design"];

// Middleware guard: require tenant connection attached by resolveTenant
function ensureTenantModels(req, res, next) {
  if (!req.tenantDb) {
    return res.status(400).json({ error: "Tenant database connection missing" });
  }
  req.tenantModels = getTenantModels(req.tenantDb);
  next();
}

router.use(ensureTenantModels);

/**
 * GET /api/admin/hub/overview
 * Optional query: ?field=AI|ML|Database|Web Dev|Backend|System Design
 * Returns real DB records from company_private, admin_data, manager_data, employee_data.
 */
router.get("/overview", async (req, res) => {
  try {
    const { CompanyPrivate, AdminRecruitment, AdminTeamAndRoles, AdminBillingPayments, ManagerData, EmployeeData } = req.tenantModels;
    const { field } = req.query;

    const empFilter = field && ALLOWED_FIELDS.includes(field) ? { field } : {};

    const [companyPrivate, adminSections, managers, employees] = await Promise.all([
      CompanyPrivate.findOne({}).select("-companyPasswordHash").lean(),
      AdminData.find({}).lean(),
      ManagerData.find({}).sort({ registerTime: -1 }).lean(),
      EmployeeData.find(empFilter).sort({ name: 1 }).lean(),
    ]);

    const sectionsMap = {};
    for (const doc of adminSections) {
      sectionsMap[doc.section] = doc.payload || {};
    }

    return res.json({
      success: true,
      company: companyPrivate || null,
      fields: ALLOWED_FIELDS,
      managers,
      employees,
      sections: {
        employees_work_report: sectionsMap.employees_work_report || {},
        work_hours: sectionsMap.work_hours || {},
        team_and_roles: sectionsMap.team_and_roles || { teams: [] },
        recruitment: sectionsMap.recruitment || { openRoles: [] },
        billing_payments: sectionsMap.billing_payments || { payoutQueue: [] },
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load admin overview" });
  }
});

/**
 * POST /api/admin/hub/recruitment
 * Add a real open job role into admin_data.recruitment
 */
router.post("/recruitment", async (req, res) => {
  try {
    const { AdminRecruitment } = req.tenantModels;
    const { title, field, openings, status = "Open" } = req.body;

    if (!title || !field || !ALLOWED_FIELDS.includes(field)) {
      return res.status(400).json({ error: "Valid title and field are required" });
    }

    const newRole = {
      id: `role-${Date.now()}`,
      title: String(title).trim(),
      field,
      openings: Math.max(1, Number(openings) || 1),
      status,
      createdAt: new Date(),
    };

    const existing = await AdminRecruitment.findOne({ section: "recruitment" });
    const updated = await AdminRecruitment.findOneAndUpdate(
      { section: "recruitment" },
      {
        $set: {
          "payload.openRoles": [newRole, ...currentRoles],
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({ success: true, role: newRole, openRoles: updated.payload.openRoles });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create job opening" });
  }
});

/**
 * POST /api/admin/hub/team-roles
 * Save a real project team entry into admin_data.team_and_roles
 */
router.post("/team-roles", async (req, res) => {
  try {
    const { AdminRecruitment } = req.tenantModels;
    const { project, lead, gitRepo, dailyReport, members = [] } = req.body;

    if (!project || !lead) {
      return res.status(400).json({ error: "project and lead are required" });
    }

    const entry = {
      id: `team-${Date.now()}`,
      project: String(project).trim(),
      lead: String(lead).trim(),
      gitRepo: gitRepo ? String(gitRepo).trim() : "",
      dailyReport: dailyReport ? String(dailyReport).trim() : "",
      members: Array.isArray(members) ? members : [],
      updatedAt: new Date(),
    };

    const existing = await AdminTeamAndRoles.findOne({ section: "team_and_roles" });
    const updated = await AdminTeamAndRoles.findOneAndUpdate(
      { section: "team_and_roles" },
      {
        $set: {
          "payload.teams": [entry, ...currentTeams],
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({ success: true, team: entry, teams: updated.payload.teams });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to save team role entry" });
  }
});

/**
 * POST /api/admin/hub/billing/razorpay-order
 * Creates a real Razorpay order using RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET from .env
 */
router.post("/billing/razorpay-order", async (req, res) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({
        error: "RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET missing in backend .env",
      });
    }

    const { amountInInr, purpose = "workspace_subscription", recipientEmail = "" } = req.body;
    const amountPaise = Math.round(Number(amountInInr) * 100);
    if (!amountPaise || amountPaise < 100) {
      return res.status(400).json({ error: "Minimum valid amount is INR 1" });
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `rcpt_${Date.now()}`,
        notes: { purpose, recipientEmail },
      }),
    });

    const order = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: order?.error?.description || "Razorpay order failed" });
    }

    return res.json({
      success: true,
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to create Razorpay order" });
  }
});

/**
 * POST /api/admin/hub/billing/verify
 * Verifies Razorpay HMAC SHA256 signature and updates real payment status in MongoDB.
 */
router.post("/billing/verify", async (req, res) => {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ error: "RAZORPAY_KEY_SECRET missing in backend .env" });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      recipientType, // "manager" | "employee" | "subscription"
      recipientEmail,
      amountInInr,
    } = req.body;

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    const { AdminBillingPayments, ManagerData, EmployeeData } = req.tenantModels;
    const today = new Date().toISOString().slice(0, 10);

    if (recipientType === "manager" && recipientEmail) {
      await ManagerData.updateOne(
        { email: recipientEmail },
        { $set: { lastPaymentDate: today, currentMonthStatus: "Paid" } }
      );
    } else if (recipientType === "employee" && recipientEmail) {
      await EmployeeData.updateOne(
        { email: recipientEmail },
        { $set: { lastPaymentDate: today, currentMonthStatus: "Paid" } }
      );
    }

    const existing = await AdminBillingPayments.findOne({ section: "billing_payments" });
    await AdminBillingPayments.findOneAndUpdate(
      { section: "billing_payments" },
      { $set: { "payload.history": [tx, ...history], updatedAt: new Date() } },
      { upsert: true, new: true }
    );

    return res.json({ success: true, verified: true, transaction: tx });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Payment verification failed" });
  }
});

module.exports = router;
