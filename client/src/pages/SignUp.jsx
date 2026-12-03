import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, KeyRound, Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

// One input with a left icon and an optional show/hide eye button
function Field({ icon: Icon, type = "text", toggle = false, ...props }) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70" />
      <input
        type={toggle && show ? "text" : type}
        className={`w-full bg-white/5 border border-white/15 text-white rounded-xl py-3.5 pl-11 placeholder:text-white/50 focus:outline-none focus:border-accent-2 transition ${
          toggle ? "pr-12" : "pr-4"
        }`}
        {...props}
      />
      {toggle && (
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide" : "Show"}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  );
}

export default function SignUp() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", confirm: "", pin: "", confirmPin: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  // PIN fields accept digits only
  const setDigits = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value.replace(/\D/g, "") });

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

  return (
    <div
      data-theme="dark"
      className="relative min-h-screen overflow-hidden font-sans text-white flex items-center justify-center p-4 md:p-8"
      style={{ background: "linear-gradient(135deg, #1b1360 0%, #0a0d22 45%, #1a2fa8 100%)" }}
    >
      {/* Decorative glows */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-accent/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-blue-600/40 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 left-1/3 w-72 h-72 rounded-full bg-accent-2/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-5xl flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16">
        {/* Left: branding */}
        <div className="lg:flex-1 text-center lg:text-left">
          <h1 className="font-serif font-bold text-4xl sm:text-5xl lg:text-6xl leading-tight">
            Password Manager
            <span className="block w-fit mx-auto lg:mx-0 text-gold relative">
              for Dummies
              <svg
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                className="absolute left-0 -bottom-2 w-full h-3"
                fill="none"
              >
                <path
                  d="M3 9 C 60 2, 150 2, 297 8"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
          <p className="mt-8 text-white/75 max-w-sm mx-auto lg:mx-0">
            Store, manage, and access your passwords securely — the easy way!
          </p>
        </div>

        {/* Right: glass sign up card */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm lg:w-96 shrink-0 bg-white/5 backdrop-blur-xl border border-white/15 rounded-3xl p-8 space-y-4 shadow-2xl"
        >
          <div>
            <h2 className="font-serif font-bold text-3xl">Create account</h2>
            <p className="text-sm text-white/70 mt-1">Set up your secure vault in a minute.</p>
          </div>

          {error && (
            <p className="text-sm text-red-200 bg-red-500/15 border border-red-400/30 p-3 rounded-xl">
              {error}
            </p>
          )}

          <Field
            icon={Mail}
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
            required
          />
          <Field
            icon={Lock}
            type="password"
            toggle
            placeholder="Password (8+ characters)"
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
            required
          />
          <Field
            icon={Lock}
            type="password"
            toggle
            placeholder="Confirm password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={set("confirm")}
            required
          />
          <Field
            icon={KeyRound}
            type="password"
            toggle
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit PIN"
            autoComplete="off"
            value={form.pin}
            onChange={setDigits("pin")}
            required
          />
          <Field
            icon={KeyRound}
            type="password"
            toggle
            inputMode="numeric"
            maxLength={6}
            placeholder="Confirm PIN"
            autoComplete="off"
            value={form.confirmPin}
            onChange={setDigits("confirmPin")}
            required
          />

          <div className="flex items-start gap-2 bg-white/5 border border-white/10 rounded-xl p-3">
            <ShieldCheck size={16} className="text-gold shrink-0 mt-0.5" />
            <p className="text-xs text-white/70">
              Your PIN is needed for every vault action. Your password also encrypts your vault, so
              if you forget it, your saved passwords cannot be recovered.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-2 text-white font-semibold rounded-xl py-3.5 flex items-center justify-center gap-2 shadow-lg shadow-accent/40 transition disabled:opacity-50"
          >
            {loading ? "Creating..." : <>Sign up <ArrowRight size={18} /></>}
          </button>

          <p className="text-sm text-white/70 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-accent-2 font-semibold hover:text-white">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
  
}