import { TenantProvider } from "./context/TenantContext";
import TenantLogin from "./pages/TenantLogin";

export default function App() {
  return (
    <TenantProvider>
      <TenantLogin />
    </TenantProvider>
  );
}
