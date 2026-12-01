import { useState } from "react";
import { KeyRound, CheckCircle2 } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import PinModal from "./PinModal";

export default function PinTestPrompt() {
  const { markPinTested, dismissPinTest } = useAuth();
  const [step, setStep] = useState("intro"); // "intro" | "pin" | "done"
  const [error, setError] = useState("");

  async function handleVerified(pinToken) {
    try {
      await api("/auth/pin-tested", { method: "POST", pinToken });
      setStep("done");
    } catch (err) {
      setError(err.message);
      setStep("intro");
    }
  }

  if (step === "pin") {
    return <PinModal onVerified={handleVerified} onCancel={() => setStep("intro")} />;
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-panel border border-line text-white rounded-2xl shadow-xl p-6 w-full max-w-sm text-center space-y-4">
        {step === "done" ? (
          <>
            <CheckCircle2 size={48} className="text-green-400 mx-auto" />
            <h2 className="text-xl font-bold font-serif">PIN confirmed</h2>
            <p className="text-sm text-muted">
              Great, you remembered it. You are all set to use your vault.
            </p>
            <button
              onClick={markPinTested}
              className="w-full px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-2 text-white font-semibold"
            >
              Continue
            </button>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl bg-accent/20 flex items-center justify-center mx-auto">
              <KeyRound size={26} className="text-gold" />
            </div>
            <h2 className="text-xl font-bold font-serif">Test your PIN</h2>
            <p className="text-sm text-muted">
              Welcome! Before you start, let us make sure you remember your 6-digit PIN. You will
              need it for every vault action, and it cannot be shown to you later.
            </p>

            {error && (
              <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 p-2 rounded-xl">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <button
                onClick={dismissPinTest}
                className="flex-1 px-4 py-2.5 rounded-xl border border-line text-muted hover:text-white"
              >
                Later
              </button>
              <button
                onClick={() => {
                  setError("");
                  setStep("pin");
                }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-2 text-white font-semibold"
              >
                Test my PIN
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
