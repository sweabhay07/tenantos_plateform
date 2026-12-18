import { createContext, useContext, useEffect, useState } from "react";
import { getSubdomain } from "../utils/getSubdomain";

const TenantContext = createContext(null);
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

export function TenantProvider({ children }) {
  const subdomain = getSubdomain();
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(Boolean(subdomain));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!subdomain) {
      setLoading(false);
      return;
    }

    fetch(`${API_BASE}/api/tenants/current`, {
      headers: { "x-tenant-subdomain": subdomain },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || "Tenant not found");
        const resolved = data.tenant || data;
        setTenant(resolved);

        const primary = resolved.branding?.primaryColor || "#2563eb";
        const accent = resolved.branding?.accentColor || "#e0e7ff";
        document.documentElement.style.setProperty("--tenant-primary", primary);
        document.documentElement.style.setProperty("--tenant-accent", accent);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [subdomain]);

  return (
    <TenantContext.Provider value={{ subdomain, tenant, loading, error }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  return useContext(TenantContext);
}
