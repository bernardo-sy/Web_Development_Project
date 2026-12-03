import { useState } from "react";
import { api } from "../lib/api";
 
export default function PinModal({ onVerified, onCancel, endpoint = "/auth/verify-pin" }) {
  console.log("PinModal props:", { onVerified, onCancel });   // add
  console.trace("PinModal rendered from");  

  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
 
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    let data;
    try {
      data = await api(endpoint, { method: "POST", body: { pin } });
    } catch (err) {
      setPin("");
      setError(
        err.data?.attemptsLeft !== undefined
          ? `${err.message}. ${err.data.attemptsLeft} attempt(s) left.`
          : err.message
      );
      setLoading(false);
      return;
    }
    setLoading(false);

    if (typeof onVerified !== "function") {
      setError(`DEBUG: onVerified is ${typeof onVerified}, endpoint ${endpoint}`);
      return;
    }
    try {
      onVerified(data.pinToken);
    } catch (err) {
      console.error(err);
      setError(`DEBUG: callback threw: ${err.message}`);
    }
  }
 
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={handleSubmit}
        className="bg-panel border border-line text-white rounded-2xl shadow-xl p-6 w-full max-w-sm space-y-4"
      >
        <h2 className="text-lg font-bold font-serif">Enter your PIN (3)</h2>
        <p className="text-sm text-muted">This action needs your 6-digit PIN.</p>
 
        {error && (
          <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 p-2 rounded-xl">
            {error}
          </p>
        )}
 
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          placeholder="••••••"
          className="w-full bg-night border border-line text-white rounded-xl px-3 py-2.5 text-center text-2xl tracking-widest placeholder:text-muted focus:outline-none focus:border-accent"
        />
 
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-line text-muted hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pin.length !== 6 || loading}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-2 text-white font-semibold disabled:opacity-50"
          >
            {loading ? "Checking..." : "Verify"}
          </button>
        </div>
      </form>
    </div>
  );
}
 