import { useState } from "react";
import { api } from "../lib/api";

export default function PinModal({ onVerified, onCancel, endpoint = "/auth/verify-pin" }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api(endpoint, { method: "POST", body: { pin } });
      onVerified(data.pinToken);
    } catch (err) {
      setPin("");
      setError(
        err.data?.attemptsLeft !== undefined
          ? `${err.message}. ${err.data.attemptsLeft} attempt(s) left.`
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 w-full max-w-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-800">Enter your PIN</h2>
        <p className="text-sm text-slate-600">This action needs your 6-digit PIN.</p>

        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          placeholder="••••••"
          className="w-full border rounded px-3 py-2 text-center text-2xl tracking-widest"
        />

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded border text-slate-700">
            Cancel
          </button>
          <button
            type="submit"
            disabled={pin.length !== 6 || loading}
            className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
          >
            {loading ? "Checking..." : "Verify"}
          </button>
        </div>
      </form>
    </div>
  );
}