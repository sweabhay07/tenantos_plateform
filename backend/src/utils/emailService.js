const nodemailer = require("nodemailer");

function getBrandFrom() {
  return process.env.MAIL_FROM || process.env.SMTP_FROM || "TenantOS <onboarding@resend.dev>";
}

async function sendViaResend({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getBrandFrom(),
      to: [to],
      subject,
      text,
      html,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Resend failed with HTTP ${res.status}`);
  }
  console.log(`[RESEND SENT] To: ${to} | Id: ${data.id}`);
  return { sent: true, provider: "resend", id: data.id };
}

async function sendViaSmtp({ to, subject, text, html }) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: getBrandFrom(),
    to,
    subject,
    text,
    html,
  });

  console.log(`[SMTP SENT] To: ${to} | MessageId: ${info.messageId}`);
  return { sent: true, provider: "smtp", messageId: info.messageId };
}

async function sendEmail({ to, subject, text }) {
  if (!to) return { sent: false, reason: "missing_to" };

  const html = `
    <div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#fff;padding:24px;border-radius:12px;">
      <div style="color:#facc15;font-weight:700;font-size:18px;margin-bottom:10px;">● TenantOS</div>
      <div style="font-size:15px;line-height:1.6;color:#e4e4e7;">${String(text).replace(/\n/g, "<br/>")}</div>
      <hr style="border:none;border-top:1px solid #27272a;margin:18px 0;"/>
      <div style="font-size:12px;color:#a1a1aa;">Automated workspace notification from TenantOS.</div>
    </div>
  `;

  try {
    const resendResult = await sendViaResend({ to, subject, text, html });
    if (resendResult) return resendResult;

    const smtpResult = await sendViaSmtp({ to, subject, text, html });
    if (smtpResult) return smtpResult;

    console.log(`[EMAIL FALLBACK - NO PROVIDER ENV] To: ${to} | Subject: ${subject} | Body: ${text}`);
    return { sent: false, reason: "provider_not_configured" };
  } catch (err) {
    console.error(`[EMAIL ERROR] To: ${to} | ${err.message}`);
    return { sent: false, reason: err.message };
  }
}

module.exports = { sendEmail };
