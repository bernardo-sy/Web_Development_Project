import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PinTestPrompt from "../components/PinTestPrompt";

import {
  Home,
  Lock,
  //ScrollText,
  Settings,
  KeyRound,
  ShieldCheck,
  Clock,
  ArrowRight,
  Pencil,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import AppShell from "../components/AppShell";
import StatCard from "../components/StatCard";
 
const fmtDate = (d) =>
  d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const fmtTime = (d) =>
  d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
 
export default function Dashboard() {
  const { user, logout, pinTestDismissed } = useAuth();
  const [data, setData] = useState({ total: 0, entries: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
 
  useEffect(() => {
    api("/vault")
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
 
  const name = user.email.split("@")[0];
  const displayName = name.charAt(0).toUpperCase() + name.slice(1);
  const initials = name.slice(0, 2).toUpperCase();
 
  const accounts = new Set(data.entries.map((e) => e.site_name.toLowerCase())).size;
 
  const latest = data.entries.reduce((max, e) => {
    const t = new Date(e.updated_at).getTime();
    return t > max ? t : max;
  }, 0);
 
  // Recent activity is built from the saved entries (added / updated times)
  const activity = data.entries
    .flatMap((e) => {
      const items = [
        {
          id: `a${e.id}`,
          icon: KeyRound,
          text: `Password added: ${e.site_name}`,
          at: new Date(e.created_at),
        },
      ];
      if (new Date(e.updated_at) - new Date(e.created_at) > 1000) {
        items.push({
          id: `u${e.id}`,
          icon: Pencil,
          text: `Password updated: ${e.site_name}`,
          at: new Date(e.updated_at),
        });
      }
      return items;
    })
    .sort((a, b) => b.at - a.at)
    .slice(0, 4);
 
  const nav = [
    { label: "Dashboard", icon: Home, to: "/dashboard", active: true },
    { label: "My Vault", icon: Lock, to: "/vault" },
    { label: "Settings", icon: Settings, disabled: true },
  ];
 
  const footer = (
    <div className="bg-panel-2/60 border border-line rounded-2xl p-4 flex items-start gap-3">
      <ShieldCheck className="text-green-400 shrink-0" size={28} />
      <div>
        <p className="text-sm font-semibold text-green-300">Stay Secure!</p>
        <p className="text-xs text-muted">Keep your passwords safe and updated.</p>
      </div>
    </div>
  );
 
  return (
    <AppShell nav={nav} onLogout={logout} footer={footer}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">Dashboard</h1>
          <p className="text-sm text-muted">Welcome back, {displayName}!</p>
        </div>
        <div className="flex items-center gap-3 bg-panel-2/60 border border-line rounded-full pl-2 pr-4 py-1.5">
          <span className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-xs font-bold">
            {initials}
          </span>
          <span className="text-sm hidden sm:inline">{user.email}</span>
        </div>
      </div>
 
      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 p-3 rounded-xl">
          {error}
        </p>
      )}
 
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={KeyRound}
          color="bg-accent"
          label="Saved Passwords"
          value={loading ? "…" : data.total}
        />
        <StatCard
          icon={ShieldCheck}
          color="bg-emerald-500"
          label="Your Accounts"
          value={loading ? "…" : accounts}
        />
        <StatCard
          icon={Clock}
          color="bg-orange-500"
          label="Last Activity"
          value={loading ? "…" : latest ? fmtDate(new Date(latest)) : "None yet"}
        />
      </div>
 
      <div className="bg-panel-2/60 border border-line rounded-2xl p-6 flex items-center justify-between gap-4 overflow-hidden">
        <div>
          <h2 className="text-2xl font-bold font-serif">Your Vault</h2>
          <p className="text-sm text-muted mb-4">Quickly access and manage your passwords.</p>
          <Link
            to="/vault"
            className="inline-flex items-center gap-2 bg-accent hover:bg-accent-2 text-white text-sm font-semibold px-5 py-3 rounded-xl transition"
          >
            View Vault <ArrowRight size={16} />
          </Link>
        </div>
        <div className="hidden sm:flex w-28 h-28 rounded-3xl bg-accent/30 border border-accent/40 items-center justify-center shrink-0">
          <Lock size={52} className="text-gold" />
        </div>
      </div>
 
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-panel-2/60 border border-line rounded-2xl p-5">
          <h2 className="font-bold font-serif text-lg mb-4">Recent Activity</h2>
          {activity.length === 0 ? (
            <p className="text-sm text-muted">No activity yet. Add your first credential in the vault.</p>
          ) : (
            <ul className="space-y-4">
              {activity.map((a) => (
                <li key={a.id} className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center shrink-0">
                    <a.icon size={16} className="text-accent-2" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{a.text}</p>
                    <p className="text-xs text-muted">
                      {fmtDate(a.at)} &bull; {fmtTime(a.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
 
        <div className="bg-panel-2/60 border border-line rounded-2xl p-5">
          <h2 className="font-bold font-serif text-lg mb-4">Saved Accounts</h2>
          {data.entries.length === 0 ? (
            <p className="text-sm text-muted">Nothing saved yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.entries.map((e) => (
                <li key={e.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{e.site_name}</p>
                    <p className="text-xs text-muted truncate">{e.account_username}</p>
                  </div>
                  <span className="font-mono text-muted">••••••••</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {!user.pinTested && !pinTestDismissed && <PinTestPrompt />}

    </AppShell>
  );
}
 