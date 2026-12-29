const express = require("express");
const resolveTenant = require("../middleware/resolveTenant");
const { verifyToken, requireRole } = require("../middleware/requireAuth");
const getTenantUserModel = require("../models/TenantUser");
const getTaskModel = require("../models/Task");
const getBillingInvoiceModel = require("../models/BillingInvoice");
const { sendEmail } = require("../utils/emailService");
const { logActivity } = require("../utils/activityLogger");

const router = express.Router();
router.use(resolveTenant, verifyToken, requireRole("Admin"));

router.get("/summary", async (req, res, next) => {
  try {
    const User = getTenantUserModel(req.tenantDb);
    const Task = getTaskModel(req.tenantDb);
    const Invoice = getBillingInvoiceModel(req.tenantDb);

    const [seatCount, taskCount, invoices] = await Promise.all([
      User.countDocuments(),
      Task.countDocuments(),
      Invoice.find().sort({ createdAt: -1 }).lean(),
    ]);

    res.json({
      success: true,
      plan: {
        name: "Pro Workspace",
        price: 2499,
        currency: "INR",
        cycle: "Monthly",
        status: invoices.length > 0 ? "Paid" : "Pending Payment",
      },
      usage: {
        seatsUsed: seatCount,
        seatsLimit: 50,
        tasksUsed: taskCount,
        tasksLimit: 1000,
      },
      invoices,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/pay", async (req, res, next) => {
  try {
    const { method = "UPI", amount = 2499, planName = "Pro Workspace" } = req.body;
    const allowedMethods = ["UPI", "Card", "Net Banking"];
    if (!allowedMethods.includes(method)) {
      return res.status(400).json({ error: "Invalid payment method" });
    }

    const Invoice = getBillingInvoiceModel(req.tenantDb);
    const invoice = await Invoice.create({
      invoiceId: `INV-${Date.now().toString().slice(-6)}`,
      planName,
      amount: Number(amount),
      currency: "INR",
      method,
      status: "Paid",
      paidByEmail: req.user.email,
      paidByName: req.user.name || req.user.email,
    });

    await logActivity(req.tenantDb, {
      user: req.user,
      action: "PAYMENT_COMPLETED",
      details: `Paid ₹${Number(amount).toLocaleString("en-IN")} via ${method} (${invoice.invoiceId})`,
      target: invoice.invoiceId,
    });

    await sendEmail({
      to: req.user.email,
      subject: `Payment Receipt ${invoice.invoiceId} - ${req.tenant.name}`,
      text: `Payment of ₹${Number(amount).toLocaleString("en-IN")} for ${planName} via ${method} is recorded in MongoDB.`,
    });

    res.status(201).json({
      success: true,
      message: `Payment of ₹${Number(amount).toLocaleString("en-IN")} via ${method} saved!`,
      invoice,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
