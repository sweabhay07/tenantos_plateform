const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema(
  {
    subdomain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    dbUri: {
      type: String,
      required: true,
    },
    branding: {
      primaryColor: { type: String, default: "#2563eb" },
      accentColor: { type: String, default: "#e0e7ff" },
      tagline: { type: String, default: "Sign in to your isolated tenant workspace" },
      logoUrl: { type: String, default: "" },
    },
    companyPasswordHash: { type: String, default: "" },
    failedAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Tenant", tenantSchema);
