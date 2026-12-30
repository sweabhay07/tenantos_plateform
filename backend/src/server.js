require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const tenantRoutes = require("./routes/tenantRoutes");
const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const teamRoutes = require("./routes/teamRoutes");
const timeRoutes = require("./routes/timeRoutes");
const billingRoutes = require("./routes/billingRoutes");
const adminHubRoutes = require("./routes/adminHubRoutes");
const resolveTenant = require("./middleware/resolveTenant");
const { verifyToken, requireRole } = require("./middleware/requireAuth");
const activityRoutes = require("./routes/activityRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "TenantOS server is running" });
});

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", service: "TenantOS", uptime: process.uptime() })
);

app.use("/api/tenants", tenantRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/time", timeRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/admin/hub", resolveTenant, verifyToken, requireRole("admin"), adminHubRoutes);
app.use("/api/activity", activityRoutes);

connectDB(MONGO_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error connecting to MongoDB:", err);
    process.exit(1);
  });
