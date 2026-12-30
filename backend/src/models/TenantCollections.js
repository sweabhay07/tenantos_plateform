const mongoose = require("mongoose");

const companyPrivateSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true },
    subdomain: { type: String, required: true, unique: true },
    companyPasswordHash: { type: String, required: true },
    adminContactName: { type: String, default: "" },
    adminEmail: { type: String, default: "" },
    adminPasswordHint: { type: String, default: "" },
    plan: { type: String, default: "Starter" },
    monthlyPrice: { type: Number, default: 0 },
    seatLimit: { type: Number, default: 10 },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "company_private" }
);

const sectionSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, unique: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    updatedAt: { type: Date, default: Date.now },
  },
  { minimize: false }
);

const managerDataSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    field: { type: String, default: "Backend" },
    packageAmount: { type: Number, default: 0 },
    lastPaymentDate: { type: String, default: "" },
    currentMonthStatus: { type: String, default: "Pending" },
    registerTime: { type: Date, default: Date.now },
    loginTime: { type: Date, default: null },
    logoutTime: { type: Date, default: null },
    activeMinutes: { type: Number, default: 0 },
    assignedProject: { type: String, default: "" },
  },
  { collection: "manager_data" }
);

const employeeDataSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    field: { type: String, default: "Web Dev" },
    roleTitle: { type: String, default: "Engineer" },
    packageAmount: { type: Number, default: 0 },
    lastPaymentDate: { type: String, default: "" },
    currentMonthStatus: { type: String, default: "Pending" },
    loginTime: { type: Date, default: null },
    logoutTime: { type: Date, default: null },
    workingHours: { type: Number, default: 0 },
    projectName: { type: String, default: "" },
    gitRepo: { type: String, default: "" },
  },
  { collection: "employee_data" }
);

function getTenantModels(tenantConn) {
  const CompanyPrivate =
    tenantConn.models.CompanyPrivate ||
    tenantConn.model("CompanyPrivate", companyPrivateSchema, "company_private");

  const AdminRecruitment =
    tenantConn.models.AdminRecruitment ||
    tenantConn.model("AdminRecruitment", sectionSchema, "admin_recruitment");

  const AdminTeamAndRoles =
    tenantConn.models.AdminTeamAndRoles ||
    tenantConn.model("AdminTeamAndRoles", sectionSchema, "admin_team_and_roles");

  const AdminBillingPayments =
    tenantConn.models.AdminBillingPayments ||
    tenantConn.model("AdminBillingPayments", sectionSchema, "admin_billing_payments");

  const ManagerData =
    tenantConn.models.ManagerData ||
    tenantConn.model("ManagerData", managerDataSchema, "manager_data");

  const EmployeeData =
    tenantConn.models.EmployeeData ||
    tenantConn.model("EmployeeData", employeeDataSchema, "employee_data");

  return {
    CompanyPrivate,
    AdminRecruitment,
    AdminTeamAndRoles,
    AdminBillingPayments,
    ManagerData,
    EmployeeData,
  };
}

module.exports = { getTenantModels };
