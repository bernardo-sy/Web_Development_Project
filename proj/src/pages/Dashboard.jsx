import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [data, setData] = useState({ total: 0, entries: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/vault")
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <button onClick={logout} className="text-slate-600 underline">Log out</button>
          </div>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        <div className="bg-white rounded-xl shadow p-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">Saved passwords</p>
            <p className="text-4xl font-bold text-slate-800">{loading ? "…" : data.total}</p>
          </div>
          <Link to="/vault" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Open vault
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-semibold text-slate-800 mb-3">Your accounts</h2>
          {data.entries.length === 0 ? (
            <p className="text-slate-500 text-sm">Nothing saved yet. Open the vault to add your first credential.</p>
          ) : (
            <ul className="divide-y">
              {data.entries.map((e) => (
                <li key={e.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{e.site_name}</p>
                    <p className="text-sm text-slate-500 truncate">{e.account_username}</p>
                  </div>
                  <span className="font-mono text-slate-400">••••••••</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}