const crypto = require("crypto");

const captchas = new Map();

function generateCaptcha() {
  const id = crypto.randomBytes(8).toString("hex");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  captchas.set(id, { code, expiresAt: Date.now() + 5 * 60 * 1000 });
  return { id, code };
}

function verifyCaptcha(id, input) {
  const record = captchas.get(id);
  if (!record) return false;
  captchas.delete(id);
  if (Date.now() > record.expiresAt) return false;
  return record.code.toUpperCase() === String(input || "").trim().toUpperCase();
}

module.exports = { generateCaptcha, verifyCaptcha };
