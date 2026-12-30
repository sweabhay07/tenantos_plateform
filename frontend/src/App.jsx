import React, { useState } from "react";
import CompanyGate from "./pages/auth/CompanyGate";
import RoleHub from "./pages/auth/RoleHub";
import RoleAuthPage from "./pages/auth/RoleAuthPage";
import AdminPortal from "./pages/admin/AdminPortal";
import ManagerPortal from "./pages/manager/ManagerPortal";
import EmployeePortal from "./pages/employee/EmployeePortal";

export default function App() {
  const [stage, setStage] = useState("company"); // "company" | "roles" | "auth" | "portal"
  const [tenant, setTenant] = useState(() => {
    const sub = sessionStorage.getItem("tenantos_subdomain");
    return sub ? { subdomain: sub, companyName: sub } : null;
  });
  const [selectedRole, setSelectedRole] = useState("admin");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("tenantos_user") || "null");
    } catch {
      return null;
    }
  });

  function returnToCompany() {
    sessionStorage.removeItem("tenantos_token");
    sessionStorage.removeItem("tenantos_subdomain");
    sessionStorage.removeItem("tenantos_user");
    setUser(null);
    setTenant(null);
    setStage("company");
  }

  function handleLogout() {
    sessionStorage.removeItem("tenantos_token");
    sessionStorage.removeItem("tenantos_user");
    setUser(null);
    setStage("roles");
  }

  if (stage === "company" || !tenant) {
    return (
      <CompanyGate
        onCompanyReady={(t) => {
          setTenant(t);
          if (t?.subdomain) {
            sessionStorage.setItem("tenantos_subdomain", t.subdomain);
          }
          setStage("roles");
        }}
      />
    );
  }

  if (stage === "roles") {
    return (
      <RoleHub
        company={tenant}
        onBackToCompany={returnToCompany}
        onSelectRole={(roleKey) => {
          setSelectedRole(roleKey);
          setStage("auth");
        }}
      />
    );
  }

  if (stage === "auth") {
    return (
      <RoleAuthPage
        company={tenant}
        role={selectedRole}
        onBackToRoleHub={() => setStage("roles")}
        onExitToCompanyGate={returnToCompany}
        onAuthenticated={({ user: authUser, role: authRole }) => {
          const normalizedUser = { ...(authUser || {}), role: authUser?.role || authRole };
          setUser(normalizedUser);
          sessionStorage.setItem("tenantos_user", JSON.stringify(normalizedUser));
          setStage("portal");
        }}
      />
    );
  }

  const portalProps = {
    company: tenant,
    tenant,
    subdomain: tenant?.subdomain,
    user,
    onLogout: handleLogout,
    onSwitchWorkspace: returnToCompany,
  };

  const roleNorm = String(user?.role || selectedRole || "").toLowerCase();
  if (roleNorm === "admin") return <AdminPortal {...portalProps} />;
  if (roleNorm === "manager") return <ManagerPortal {...portalProps} />;
  return <EmployeePortal {...portalProps} />;
}
