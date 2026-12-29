import { useEffect, useState } from "react";
import CompanyGate from "./pages/auth/CompanyGate";
import RoleHub from "./pages/auth/RoleHub";
import AdminPortal from "./pages/admin/AdminPortal";
import ManagerPortal from "./pages/manager/ManagerPortal";
import EmployeePortal from "./pages/employee/EmployeePortal";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

export default function App() {
  const [stage, setStage] = useState("loading");
  const [tenant, setTenant] = useState(null);
  const [user, setUser] = useState(null);

  const verifySession = async () => {
    const token = sessionStorage.getItem("tenantos_token");
    const subdomain = sessionStorage.getItem("tenantos_subdomain");
    if (!token || !subdomain) return setStage("company");

    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}`, "x-tenant-subdomain": subdomain },
        credentials: "include",
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTenant(data.tenant);
      setUser(data.user);
      setStage("portal");
    } catch {
      sessionStorage.removeItem("tenantos_token");
      sessionStorage.removeItem("tenantos_subdomain");
      setUser(null);
      setStage("company");
    }
  };

  useEffect(() => {
    verifySession();
  }, []);

  const returnToCompany = () => {
    sessionStorage.removeItem("tenantos_token");
    sessionStorage.removeItem("tenantos_subdomain");
    setUser(null);
    setTenant(null);
    setStage("company");
  };

  if (stage === "loading") {
    return (
      <div style={{ background: "#000", color: "#a1a1aa", minHeight: "100vh", display: "grid", placeItems: "center" }}>
        Verifying session...
      </div>
    );
  }

  if (stage === "company") {
    return (
      <CompanyGate
        onCompanyReady={(t) => {
          setTenant(t);
          sessionStorage.setItem("tenantos_subdomain", t.subdomain);
          setStage("roles");
        }}
      />
    );
  }

  if (stage === "roles") {
    return (
      <RoleHub
        tenant={tenant}
        onReturn={returnToCompany}
        onAuthenticated={({ token, user: u, tenant: t }) => {
          sessionStorage.setItem("tenantos_token", token);
          sessionStorage.setItem("tenantos_subdomain", t.subdomain);
          setTenant(t);
          setUser(u);
          setStage("portal");
        }}
      />
    );
  }

  const props = {
    tenant,
    subdomain: tenant?.subdomain,
    user,
    onLogout: () => {
      sessionStorage.removeItem("tenantos_token");
      setUser(null);
      setStage("roles");
    },
    onSwitchWorkspace: returnToCompany,
  };

  if (user?.role === "Admin") return <AdminPortal {...props} />;
  if (user?.role === "Manager") return <ManagerPortal {...props} />;
  return <EmployeePortal {...props} />;
}
