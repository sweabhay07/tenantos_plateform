const mongoose = require("mongoose");

const billingInvoiceSchema = new mongoose.Schema(
  {
    invoiceId: { type: String, required: true, unique: true },
    planName: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    method: { type: String, enum: ["UPI", "Card", "Net Banking"], required: true },
    status: { type: String, default: "Paid" },
    paidByEmail: { type: String, required: true },
    paidByName: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = function getBillingInvoiceModel(tenantDb) {
  return (
    tenantDb.models.BillingInvoice ||
    tenantDb.model("BillingInvoice", billingInvoiceSchema)
  );
};
