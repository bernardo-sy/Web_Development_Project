import { useEffect, useState } from "react";
import { Home, Lock, Settings, Plus, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { encryptText, decryptText } from "../lib/crypto";
import { useAuth } from "../context/AuthContext";
import AppShell from "../components/AppShell";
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
 
  const nav = [
    { label: "Dashboard", icon: Home, to: "/dashboard" },
    { label: "My Vault", icon: Lock, to: "/vault", active: true },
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
 
  const input =
    "w-full bg-night border border-line text-white rounded-xl px-3 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:border-accent";
 
  return (
    <AppShell nav={nav} onLogout={logout} footer={footer}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">My Vault</h1>
          <p className="text-sm text-muted">Securely store and manage your credentials.</p>
        </div>
        <button
          onClick={() => setForm(EMPTY)}
          className="bg-accent hover:bg-accent-2 text-white text-sm font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition shrink-0"
        >
          <Plus size={16} /> Add credential
        </button>
      </div>
 
      {error && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 p-3 rounded-xl">
          {error}
        </p>
      )}
 
      {entries.length === 0 ? (
        <div className="bg-panel-2/60 border border-dashed border-line rounded-2xl p-10 text-center">
          <Lock size={32} className="text-gold mx-auto mb-3" />
          <p className="font-bold font-serif text-lg">Your vault is empty</p>
          <p className="text-sm text-muted">Add your first credential to get started.</p>
        </div>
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
 
      {form && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-40">
          <form
            onSubmit={submitForm}
            className="bg-panel border border-line text-white rounded-2xl shadow-xl p-6 w-full max-w-sm space-y-4"
          >
            <h2 className="text-lg font-bold font-serif">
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
              <button
                type="button"
                onClick={() => setForm(null)}
                className="px-4 py-2 rounded-xl border border-line text-muted hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-2 text-white font-semibold"
              >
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
    </AppShell>
  );
}
 