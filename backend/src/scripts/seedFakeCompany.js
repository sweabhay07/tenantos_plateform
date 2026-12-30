require("dotenv").config();
const mongoose = require("mongoose");
const crypto = require("crypto");
const { getTenantModels } = require("../models/TenantCollections");
const Tenant = require("../models/Tenant");

const FIELDS = ["AI", "ML", "Database", "Web Dev", "Backend", "System Design"];

function hashPassword(raw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(raw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function run() {
  const baseUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!baseUri) throw new Error("MONGO_URI / MONGODB_URI missing in .env");

  const slug = "abhay_test_labs";
  const dbName = `tenant_${slug}`;
  const parsed = new URL(baseUri);
  parsed.pathname = "/" + dbName;

  await mongoose.connect(baseUri);
  const conn = await mongoose.createConnection(parsed.toString()).asPromise();
  const {
    CompanyPrivate,
    AdminRecruitment,
    AdminTeamAndRoles,
    AdminBillingPayments,
    ManagerData,
    EmployeeData,
  } = getTenantModels(conn);
  const now = new Date();
  const tenantDbUri = parsed.toString();
  await Tenant.updateOne(
    { subdomain: slug },
    {
      $set: {
        subdomain: slug,
        name: "Abhay Tech",
        dbUri: tenantDbUri,
        branding: {
          primaryColor: "#facc15",
          accentColor: "#eab308",
          tagline: "Seeded workspace for Abhay Tech",
          logoUrl: "",
        },
        isActive: true,
      },
    },
    { upsert: true }
  );
  await CompanyPrivate.updateOne(
    { subdomain: slug },
    {
      $set: {
        companyName: "Abhay Tech",
        subdomain: slug,
        companyPasswordHash: hashPassword("CompanyPass@123"),
        adminContactName: "Abhay Gaur",
        adminEmail: "student2025abhay@gmail.com",
        adminPasswordHint: "AdminPass@123",
        plan: "Pro Workspace",
        monthlyPrice: 2499,
        seatLimit: 50,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  const managers = [
    {
      name: "Rohan Verma",
      email: "rohan.mgr@abhaytech.local",
      field: "Backend",
      packageAmount: 1450000,
      lastPaymentDate: "2026-11-30",
      currentMonthStatus: "Paid",
      registerTime: new Date(now.getTime() - 7 * 86400000),
      loginTime: new Date(now.getTime() - 4 * 3600000),
      logoutTime: new Date(now.getTime() - 30 * 60000),
      activeMinutes: 210,
      assignedProject: "TenantOS Core",
    },
    {
      name: "Priya Nair",
      email: "priya.mgr@abhaytech.local",
      field: "AI",
      packageAmount: 1600000,
      lastPaymentDate: "2026-11-30",
      currentMonthStatus: "Pending",
      registerTime: new Date(now.getTime() - 10 * 86400000),
      loginTime: new Date(now.getTime() - 5 * 3600000),
      logoutTime: new Date(now.getTime() - 45 * 60000),
      activeMinutes: 255,
      assignedProject: "Inference Engine",
    },
  ];

  for (const m of managers) {
    await ManagerData.updateOne({ email: m.email }, { $set: m }, { upsert: true });
  }

  const employees = FIELDS.map((field, idx) => ({
    name: `Engineer ${idx + 1} (${field})`,
    email: `eng${idx + 1}.${field.toLowerCase().replace(/\s+/g, "")}@abhaytech.local`,
    field,
    roleTitle: `${field} Engineer`,
    packageAmount: 900000 + idx * 150000,
    lastPaymentDate: "2026-11-30",
    currentMonthStatus: idx % 2 === 0 ? "Paid" : "Pending",
    loginTime: new Date(now.getTime() - (3 + idx) * 3600000),
    logoutTime: new Date(now.getTime() - (1 + (idx % 2)) * 3600000),
    workingHours: 5.5 + (idx % 3),
    projectName: idx < 3 ? "TenantOS Core" : "Atlas Analytics",
    gitRepo: `https://github.com/sweabhay07/tenantos-${field.toLowerCase().replace(/\s+/g, "-")}`,
  }));

  for (const e of employees) {
    await EmployeeData.updateOne({ email: e.email }, { $set: e }, { upsert: true });
  }

  await AdminRecruitment.updateOne(
    { section: "recruitment" },
    {
      $set: {
        payload: {
          openRoles: [
            { id: "role-1", title: "Backend Engineer", field: "Backend", openings: 2, status: "Open" },
            { id: "role-2", title: "Applied AI Engineer", field: "AI", openings: 1, status: "Open" },
          ],
        },
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await AdminTeamAndRoles.updateOne(
    { section: "team_and_roles" },
    {
      $set: {
        payload: {
          teams: [
            {
              id: "team-1",
              project: "TenantOS Core",
              lead: "Rohan Verma",
              gitRepo: "https://github.com/sweabhay07/tenantos_plateform",
              dailyReport: "Verified tenant isolation and RBAC guards.",
              members: [{ name: "Engineer 1 (AI)", role: "AI Lead" }],
            },
          ],
        },
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await AdminBillingPayments.updateOne(
    { section: "billing_payments" },
    {
      $set: {
        payload: { currency: "INR", subscriptionPlan: "Pro Workspace", monthlyAmount: 2499, history: [] },
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  await conn.db.collection("admin_data").drop().catch(() => {});

  console.log("Seeded split collections in tenant_abhay_test_labs for Abhay Tech.");
  await conn.close();
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
