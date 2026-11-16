import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { encryptText, decryptText } from "../lib/crypto";
import { useAuth } from "../context/AuthContext";
import PinModal from "../components/PinModal";
import ConfirmDialog from "../components/ConfirmDialog";
import CredentialCard from "../components/CredentialCard";

const EMPTY = { siteName: "", accountUsername: "", password: "" };

export default function Vault() {
  const { cryptoKey, logout } = useAuth();
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState("");
  const [revealed, setRevealed] = useState({}); // { [id]: password }
  const [form, setForm] = useState(null); // null or { id?, ...fields }
  const [confirm, setConfirm] = useState(null);
  const [pinReq, setPinReq] = useState(null);

  async function load() {
    try {
      const data = await api("/vault");
      setEntries(data.entries);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Opens the PIN modal and resolves with a PIN token
  function requestPin() {
    return new Promise((resolve, reject) => setPinReq({ resolve, reject }));
  }

  // Runs an action only after the PIN is verified
  async function withPin(fn) {
    setError("");
    try {
      const pinToken = await requestPin();
      return await fn(pinToken);
    } catch (err) {
      if (err.message !== "cancelled") setError(err.message);
    }
  }

  function hide(id) {
    setRevealed((r) => {
      const copy = { ...r };
      delete copy[id];
      return copy;
    });
  }

  async function readEntry(id, pinToken) {
    const { entry } = await api(`/vault/${id}`, { pinToken });
    const password = await decryptText(cryptoKey, entry.password_encrypted, entry.iv);
    return { entry, password };
  }

  function reveal(id) {
    withPin(async (pinToken) => {
      const { password } = await readEntry(id, pinToken);
      setRevealed((r) => ({ ...r, [id]: password }));
      setTimeout(() => hide(id), 15000);
    });
  }

  function startEdit(id) {
    withPin(async (pinToken) => {
      const { entry, password } = await readEntry(id, pinToken);
      setForm({
        id,
        siteName: entry.site_name,
        accountUsername: entry.account_username,
        password,
      });
    });
  }

  function submitForm(e) {
    e.preventDefault();
    const editing = Boolean(form.id);
    setConfirm({
      title: editing ? "Save changes?" : "Add this credential?",
      message: `${form.siteName} (${form.accountUsername})`,
      confirmText: editing ? "Save" : "Add",
      action: () =>
        withPin(async (pinToken) => {
          const encrypted = await encryptText(cryptoKey, form.password);
          const body = {
            siteName: form.siteName,
            accountUsername: form.accountUsername,
            ...encrypted,
          };
          if (editing) {
            await api(`/vault/${form.id}`, { method: "PUT", body, pinToken });
            hide(form.id);
          } else {
            await api("/vault", { method: "POST", body, pinToken });
          }
          setForm(null);
          await load();
        }),
    });
  }

  function startDelete(entry) {
    setConfirm({
      title: "Delete this credential?",
      message: `${entry.site_name} (${entry.account_username}) will be permanently deleted.`,
      confirmText: "Delete",
      danger: true,
      action: () =>
        withPin(async (pinToken) => {
          await api(`/vault/${entry.id}`, { method: "DELETE", pinToken });
          hide(entry.id);
          await load();
        }),
    });
  }

  const input = "w-full border rounded px-3 py-2";

  return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-800">My Vault</h1>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/dashboard" className="text-blue-600 underline">Dashboard</Link>
            <button onClick={logout} className="text-slate-600 underline">Log out</button>
          </div>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        <button
          onClick={() => setForm(EMPTY)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + Add credential
        </button>

        {entries.length === 0 ? (
          <p className="text-slate-500">No saved credentials yet.</p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <CredentialCard
                key={entry.id}
                entry={entry}
                password={revealed[entry.id]}
                onReveal={() => reveal(entry.id)}
                onHide={() => hide(entry.id)}
                onEdit={() => startEdit(entry.id)}
                onDelete={() => startDelete(entry)}
              />
            ))}
          </div>
        )}
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-40">
          <form onSubmit={submitForm} className="bg-white rounded-xl shadow p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-800">
              {form.id ? "Edit credential" : "Add credential"}
            </h2>
            <input
              className={input}
              placeholder="Site or app (e.g. Facebook)"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              required
            />
            <input
              className={input}
              placeholder="Username or email"
              value={form.accountUsername}
              onChange={(e) => setForm({ ...form, accountUsername: e.target.value })}
              required
            />
            <input
              className={input}
              type="text"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2 rounded border text-slate-700">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded bg-blue-600 text-white">
                {form.id ? "Save" : "Add"}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const run = confirm.action;
            setConfirm(null);
            run();
          }}
        />
      )}

      {pinReq && (
        <PinModal
          onVerified={(token) => {
            pinReq.resolve(token);
            setPinReq(null);
          }}
          onCancel={() => {
            pinReq.reject(new Error("cancelled"));
            setPinReq(null);
          }}
        />
      )}
    </div>
  );
}