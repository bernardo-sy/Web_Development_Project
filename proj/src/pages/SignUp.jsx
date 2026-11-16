import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function SignUp() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", confirm: "", pin: "", confirmPin: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm) return setError("Passwords do not match");
    if (form.pin !== form.confirmPin) return setError("PINs do not match");

    setLoading(true);
    try {
      await signup(form.email, form.password, form.pin);
      navigate("/login");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const input = "w-full border rounded px-3 py-2";

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">Create account</h1>

        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        <input type="email" placeholder="Email" value={form.email} onChange={set("email")} className={input} required />
        <input type="password" placeholder="Password (8+ characters)" value={form.password} onChange={set("password")} className={input} required />
        <input type="password" placeholder="Confirm password" value={form.confirm} onChange={set("confirm")} className={input} required />
        <input type="password" inputMode="numeric" maxLength={6} placeholder="6-digit PIN" value={form.pin} onChange={set("pin")} className={input} required />
        <input type="password" inputMode="numeric" maxLength={6} placeholder="Confirm PIN" value={form.confirmPin} onChange={set("confirmPin")} className={input} required />

        <p className="text-xs text-slate-500">
          Your PIN is needed for every vault action. Your password also encrypts your vault, so if you forget it, your saved passwords cannot be recovered.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white rounded py-2 font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Sign up"}
        </button>

        <p className="text-sm text-slate-600 text-center">
          Already have an account? <Link to="/login" className="text-blue-600 underline">Log in</Link>
        </p>
      </form>
    </div>
  );
}