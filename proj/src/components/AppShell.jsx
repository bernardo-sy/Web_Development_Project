import { Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import Logo from "./Logo";
 
function NavItem({ item }) {
  const Icon = item.icon;
  const base =
    "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition text-left";
  const state = item.active
    ? "bg-accent text-white shadow-lg shadow-accent/30"
    : item.disabled
    ? "text-muted/50 cursor-not-allowed"
    : "text-muted hover:bg-panel-2 hover:text-ink";
 
  const content = (
    <>
      <Icon size={18} />
      <span>{item.label}</span>
      {item.disabled && (
        <span className="ml-auto text-[10px] uppercase tracking-wide">Soon</span>
      )}
    </>
  );
 
  if (item.disabled) return <div className={`${base} ${state}`}>{content}</div>;
  if (item.to) return <Link to={item.to} className={`${base} ${state}`}>{content}</Link>;
  return <button onClick={item.onClick} className={`${base} ${state}`}>{content}</button>;
}
 
export default function AppShell({ nav, onLogout, footer, children }) {
  return (
    <div className="min-h-screen bg-night text-ink font-sans p-3 md:p-5">
      <div className="min-h-[calc(100vh-2.5rem)] rounded-3xl border border-line bg-panel flex flex-col md:flex-row overflow-hidden">
        <aside className="md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-line p-5 flex flex-col gap-6">
          <Logo />
          <nav className="space-y-1">
            {nav.map((item) => (
              <NavItem key={item.label} item={item} />
            ))}
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-muted hover:bg-panel-2 hover:text-ink transition"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </nav>
          <div className="mt-auto">{footer}</div>
        </aside>
 
        <main className="flex-1 p-5 md:p-8 flex flex-col gap-6 min-w-0">{children}</main>
      </div>
    </div>
  );
}