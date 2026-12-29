const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    subdomain: { type: String, required: true, lowercase: true, index: true },
    email: { type: String, required: true, lowercase: true, index: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    used: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.models.PasswordResetCode || mongoose.model("PasswordResetCode", schema);
