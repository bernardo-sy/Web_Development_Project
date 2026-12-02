import { useEffect, useState } from "react";
import { Home, Users, ScrollText, Settings, Crown, UserPlus, KeyRound } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import AppShell from "../components/AppShell";
import PinModal from "../components/PinModal";
import ThemePicker from "../components/ThemePicker";
 
const STATUS_BADGE = {
  active: "bg-ok/15 text-ok",
  locked: "bg-warn/15 text-warn",
  suspended: "bg-danger/15 text-danger",
};
 
const ACTION_BADGE = {
  delete: "bg-danger/15 text-danger",
  lock: "bg-info/15 text-info",
  unlock: "bg-ok/15 text-ok",
  suspend: "bg-warn/15 text-warn",
};
 
const ACTIVITY = {
  signup: {
    icon: UserPlus,
    tile: "bg-ok/15 text-ok",
    text: "created an account",
  },
  password_added: {
    icon: KeyRound,
    tile: "bg-accent/20 text-accent-2",
    text: "added a password to their vault",
  },
};
 
const LABEL = { lock: "Lock", suspend: "Suspend", unlock: "Unlock", delete: "Delete permanently" };
 
const when = (d) =>
  new Date(d).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
 
function LogTable({ rows }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted">No admin actions yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted border-b border-line">
            <th className="py-3 font-medium">Date &amp; Time</th>
            <th className="font-medium">User</th>
            <th className="font-medium">Action</th>
            <th className="font-medium">Reason</th>
            <th className="font-medium">Admin</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => (
            <tr key={l.id} className="border-b border-line last:border-0">
              <td className="py-3 pr-4 whitespace-nowrap">
                {new Date(l.created_at).toLocaleString()}
              </td>
              <td className="pr-4">{l.target_email}</td>
              <td className="pr-4">
                <span
                  className={`px-2.5 py-1 rounded text-xs font-semibold capitalize ${
                    ACTION_BADGE[l.action] || "bg-muted/15 text-muted"
                  }`}
                >
                  {l.action}
                </span>
              </td>
              <td className="pr-4 text-muted">{l.reason || "—"}</td>
              <td className="text-muted">{l.admin_email}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
 
export default function AdminPanel() {
  const { admin, logout } = useAuth();
  const [tab, setTab] = useState("dashboard"); // "dashboard" | "users" | "audit" | "settings"
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [activity, setActivity] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(null); // { target, type }
  const [reason, setReason] = useState("");
  const [askPin, setAskPin] = useState(false);
  const [busy, setBusy] = useState(false);
 
  function fail(err) {
    if (err.status === 401) return logout(); // admin session expired
    setError(err.message);
  }
 
  async function load() {
    try {
      const [u, l, a] = await Promise.all([
        api("/admin/users"),
        api("/admin/logs"),
        api("/admin/activity"),
      ]);
      setUsers(u.users);
      setLogs(l.logs);
      setActivity(a.activity);
    } catch (err) {
      fail(err);
    }
  }
 
  useEffect(() => {
    load();
  }, []);
 
  function open(target, type) {
    setPending({ target, type });
    setReason("");
    setError("");
    setNotice("");
  }
 
  // Step 1: reason entered, now ask for the PIN
  function submit(e) {
    e.preventDefault();
    setAskPin(true);
  }
 
  // Step 2: PIN verified, run the action with the one-time PIN token
  async function run(pinToken) {
    setAskPin(false);
    const { target, type } = pending;
    setBusy(true);
    try {
      if (type === "delete") {
        await api(`/admin/users/${target.id}`, {
          method: "DELETE",
          body: { reason },
          pinToken,
        });
      } else {
        await api(`/admin/users/${target.id}/status`, {
          method: "PUT",
          body: { action: type, reason },
          pinToken,
        });
      }
      setNotice(`${LABEL[type]} done for ${target.email}`);
      setPending(null);
      await load();
    } catch (err) {
      fail(err);
      setPending(null);
    } finally {
      setBusy(false);
    }
  }
 
  const nav = [
    {
      label: "Dashboard",
      icon: Home,
      active: tab === "dashboard",
      onClick: () => {
        setTab("dashboard");
        load(); // refresh so new sign ups and passwords show up
      },
    },
    { label: "Manage Users", icon: Users, active: tab === "users", onClick: () => setTab("users") },
    { label: "Audit Log", icon: ScrollText, active: tab === "audit", onClick: () => setTab("audit") },
    { label: "Settings", icon: Settings, active: tab === "settings", onClick: () => setTab("settings") },
  ];
 
  const footer = (
    <div className="bg-panel-2/60 border border-line rounded-2xl p-4">
      <p className="text-sm font-semibold text-gold flex items-center gap-2">
        <Crown size={16} /> Admin Mode
      </p>
      <p className="text-xs text-muted mt-1">Manage users and monitor activity.</p>
    </div>
  );
 
  const btn = "px-2.5 py-1 text-xs rounded-lg border border-line text-muted hover:text-ink hover:bg-panel-2 transition";
 
  return (
    <AppShell nav={nav} onLogout={logout} footer={footer}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">Admin Panel</h1>
          <p className="text-sm text-muted">Manage users and monitor activity.</p>
        </div>
        <span className="text-sm text-muted bg-panel-2/60 border border-line rounded-full px-4 py-2">
          {admin.email}
        </span>
      </div>
 
      {error && (
        <p className="text-sm text-danger bg-danger/10 border border-danger/30 p-3 rounded-xl">
          {error}
        </p>
      )}
      {notice && (
        <p className="text-sm text-ok bg-ok/10 border border-ok/30 p-3 rounded-xl">
          {notice}
        </p>
      )}
 
      {tab === "dashboard" && (
        <>
          <div className="bg-panel-2/60 border border-line rounded-2xl p-5 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center shrink-0">
              <Users size={26} className="text-white" />
            </div>
            <div>
              <p className="font-bold font-serif text-lg">Users</p>
              <p className="text-xs text-muted">Total Users</p>
              <p className="text-3xl font-bold font-serif">{users.length}</p>
            </div>
          </div>
 
          <div className="bg-panel-2/60 border border-line rounded-2xl p-5">
            <h2 className="font-bold font-serif text-lg mb-4">Recent Activity</h2>
            {activity.length === 0 ? (
              <p className="text-sm text-muted">No activity yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {activity.map((a, i) => {
                  const meta = ACTIVITY[a.type];
                  const Icon = meta.icon;
                  return (
                    <li key={`${a.type}-${i}`} className="py-3 flex items-center gap-3">
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${meta.tile}`}
                      >
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm">
                          <span className="font-semibold">{a.email}</span>{" "}
                          <span className="text-muted">{meta.text}</span>
                        </p>
                        <p className="text-xs text-muted">{when(a.happened_at)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
 
      {tab === "users" && (
        <div className="bg-panel-2/60 border border-line rounded-2xl p-5">
          <h2 className="font-bold font-serif text-lg mb-3">Manage Users</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-line">
                  <th className="py-3 font-medium">Email</th>
                  <th className="font-medium">Status</th>
                  <th className="font-medium">Passwords</th>
                  <th className="font-medium">Joined</th>
                  <th className="font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-line last:border-0">
                    <td className="py-3 pr-4">{u.email}</td>
                    <td className="pr-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          STATUS_BADGE[u.status] || ""
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="pr-4">{u.entry_count}</td>
                    <td className="pr-4">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {u.status === "active" ? (
                          <>
                            <button onClick={() => open(u, "lock")} className={btn}>Lock</button>
                            <button onClick={() => open(u, "suspend")} className={btn}>Suspend</button>
                          </>
                        ) : (
                          <button onClick={() => open(u, "unlock")} className={btn}>Unlock</button>
                        )}
                        <button
                          onClick={() => open(u, "delete")}
                          className="px-2.5 py-1 text-xs rounded-lg border border-danger/40 text-danger hover:bg-danger/10 transition"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
 
      {tab === "audit" && (
        <div className="bg-panel-2/60 border border-line rounded-2xl p-5">
          <h2 className="font-bold font-serif text-lg mb-3">Audit Log</h2>
          <LogTable rows={logs} />
        </div>
      )}
 
      {tab === "settings" && <ThemePicker />}
 
      {pending && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-40">
          <form
            onSubmit={submit}
            className="bg-panel border border-line text-ink rounded-2xl shadow-xl p-6 w-full max-w-sm space-y-4"
          >
            <h2 className="text-lg font-bold font-serif">
              {LABEL[pending.type]}: {pending.target.email}
            </h2>
            {pending.type === "delete" && (
              <p className="text-sm text-danger">
                This permanently deletes the account and all of its saved passwords. It cannot be undone.
              </p>
            )}
            <textarea
              className="w-full bg-night border border-line text-ink rounded-xl px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus:border-accent"
              rows={3}
              placeholder={pending.type === "unlock" ? "Reason (optional)" : "Reason (required)"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required={pending.type !== "unlock"}
              maxLength={500}
            />
            <p className="text-xs text-muted">You will be asked for your admin PIN next.</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="px-4 py-2 rounded-xl border border-line text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`px-4 py-2 rounded-xl text-white font-semibold disabled:opacity-50 ${
                  pending.type === "delete" ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent-2"
                }`}
              >
                {busy ? "Working..." : "Continue"}
              </button>
            </div>
          </form>
        </div>
      )}
 
      {askPin && (
        <PinModal
          endpoint="/admin/verify-pin"
          onVerified={run}
          onCancel={() => setAskPin(false)}
        />
      )}
    </AppShell>
  );
}
 