import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import PinModal from "../components/PinModal";

const BADGE = {
  active: "bg-green-100 text-green-700",
  locked: "bg-yellow-100 text-yellow-700",
  suspended: "bg-orange-100 text-orange-700",
};

const LABEL = { lock: "Lock", suspend: "Suspend", unlock: "Unlock", delete: "Delete permanently" };

export default function AdminPanel() {
  const { admin, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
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
      const [u, l] = await Promise.all([api("/admin/users"), api("/admin/logs")]);
      setUsers(u.users);
      setLogs(l.logs);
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

  const btn = "px-2 py-1 text-xs rounded border";

  return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Admin Panel</h1>
            <p className="text-sm text-slate-500">{admin.email}</p>
          </div>
          <button onClick={logout} className="text-sm text-slate-600 underline">Log out</button>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
        {notice && <p className="text-sm text-green-700 bg-green-50 p-2 rounded">{notice}</p>}

        <div className="bg-white rounded-xl shadow p-4 overflow-x-auto">
          <h2 className="font-semibold text-slate-800 mb-3">Users</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b">
                <th className="py-2">Email</th>
                <th>Status</th>
                <th>Passwords</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b last:border-0">
                  <td className="py-2">{u.email}</td>
                  <td>
                    <span className={`px-2 py-0.5 rounded text-xs ${BADGE[u.status] || ""}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>{u.entry_count}</td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {u.status === "active" ? (
                        <>
                          <button onClick={() => open(u, "lock")} className={btn}>Lock</button>
                          <button onClick={() => open(u, "suspend")} className={btn}>Suspend</button>
                        </>
                      ) : (
                        <button onClick={() => open(u, "unlock")} className={btn}>Unlock</button>
                      )}
                      <button onClick={() => open(u, "delete")} className={`${btn} text-red-600 border-red-300`}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl shadow p-4 overflow-x-auto">
          <h2 className="font-semibold text-slate-800 mb-3">Audit log</h2>
          {logs.length === 0 ? (
            <p className="text-slate-500 text-sm">No admin actions yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2">When</th>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>User</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b last:border-0">
                    <td className="py-2">{new Date(l.created_at).toLocaleString()}</td>
                    <td>{l.admin_email}</td>
                    <td>{l.action}</td>
                    <td>{l.target_email}</td>
                    <td>{l.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {pending && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-40">
          <form onSubmit={submit} className="bg-white rounded-xl shadow p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-800">
              {LABEL[pending.type]}: {pending.target.email}
            </h2>
            {pending.type === "delete" && (
              <p className="text-sm text-red-600">
                This permanently deletes the account and all of its saved passwords. It cannot be undone.
              </p>
            )}
            <textarea
              className="w-full border rounded px-3 py-2"
              rows={3}
              placeholder={pending.type === "unlock" ? "Reason (optional)" : "Reason (required)"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required={pending.type !== "unlock"}
              maxLength={500}
            />
            <p className="text-xs text-slate-500">You will be asked for your admin PIN next.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPending(null)} className="px-4 py-2 rounded border text-slate-700">
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`px-4 py-2 rounded text-white disabled:opacity-50 ${
                  pending.type === "delete" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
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
    </div>
  );
}