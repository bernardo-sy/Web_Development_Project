import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const field =
    "w-full bg-white/5 border border-white/15 text-white rounded-xl py-3.5 pl-11 placeholder:text-white/50 focus:outline-none focus:border-accent-2 transition";

  return (
    <div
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

        {/* Right: glass login card */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm lg:w-96 shrink-0 bg-white/5 backdrop-blur-xl border border-white/15 rounded-3xl p-8 space-y-5 shadow-2xl"
        >
          <div>
            <h2 className="font-serif font-bold text-3xl">Log in</h2>
            <p className="text-sm text-white/70 mt-1">Welcome back! Please sign in.</p>
          </div>

          {error && (
            <p className="text-sm text-red-200 bg-red-500/15 border border-red-400/30 p-3 rounded-xl">
              {error}
            </p>
          )}

          <div className="relative">
            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70" />
            <input
              type="email"
              placeholder="Email address"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${field} pr-4`}
              required
            />
          </div>

          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${field} pr-12`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent hover:bg-accent-2 text-white font-semibold rounded-xl py-3.5 flex items-center justify-center gap-2 shadow-lg shadow-accent/40 transition disabled:opacity-50"
          >
            {loading ? "Logging in..." : <>Log in <ArrowRight size={18} /></>}
          </button>

          <p className="text-sm text-white/70 text-center">
            No account?{" "}
            <Link to="/signup" className="text-accent-2 font-semibold hover:text-white">
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}