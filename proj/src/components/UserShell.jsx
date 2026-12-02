import { Home, Lock, Settings, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AppShell from "./AppShell";
 
export default function UserShell({ active, children }) {
  const { logout } = useAuth();
 
  const nav = [
    { label: "Dashboard", icon: Home, to: "/dashboard", active: active === "dashboard" },
    { label: "My Vault", icon: Lock, to: "/vault", active: active === "vault" },
    { label: "Settings", icon: Settings, to: "/settings", active: active === "settings" },
  ];
 
  const footer = (
    <div className="bg-panel-2/60 border border-line rounded-2xl p-4 flex items-start gap-3">
      <ShieldCheck className="text-ok shrink-0" size={28} />
      <div>
        <p className="text-sm font-semibold text-ok">Stay Secure!</p>
        <p className="text-xs text-muted">Keep your passwords safe and updated.</p>
      </div>
    </div>
  );
 
  return (
    <AppShell nav={nav} onLogout={logout} footer={footer}>
      {children}
    </AppShell>
  );
}
 