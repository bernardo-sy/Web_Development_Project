import { Moon, Sun, Eye, Check } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
 
const OPTIONS = [
  {
    id: "dark",
    label: "Dark mode",
    desc: "Deep navy background. The default look.",
    icon: Moon,
    swatches: ["#0a0d22", "#11153a", "#6d4df2", "#f6c744"],
  },
  {
    id: "light",
    label: "Light mode",
    desc: "Bright background that is easy to read in daylight.",
    icon: Sun,
    swatches: ["#e7ebf5", "#ffffff", "#6d4df2", "#a16207"],
  },
  {
    id: "colorblind",
    label: "Color blind mode",
    desc: "For blue color blindness. No blue or green, just neutral grays with orange and teal.",
    icon: Eye,
    swatches: ["#0e0e10", "#18181b", "#c2410c", "#2dd4bf"],
  },
];
 
export default function ThemePicker() {
  const { theme, setTheme } = useTheme();
 
  return (
    <div className="bg-panel-2/60 border border-line rounded-2xl p-5">
      <h2 className="font-bold font-serif text-lg">Theme Color</h2>
      <p className="text-sm text-muted mb-4">
        Choose how the app looks. Your choice is saved on this device.
      </p>
 
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {OPTIONS.map((o) => {
          const Icon = o.icon;
          const active = theme === o.id;
          return (
            <button
              key={o.id}
              onClick={() => setTheme(o.id)}
              aria-pressed={active}
              className={`text-left rounded-2xl border p-4 transition ${
                active
                  ? "border-accent bg-accent/10 ring-2 ring-accent/40"
                  : "border-line hover:border-accent-2"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="w-10 h-10 rounded-xl bg-accent/15 text-accent-2 flex items-center justify-center">
                  <Icon size={20} />
                </span>
                {active && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-ok">
                    <Check size={14} /> Active
                  </span>
                )}
              </div>
              <p className="font-semibold">{o.label}</p>
              <p className="text-xs text-muted mt-1 mb-3">{o.desc}</p>
              <div className="flex gap-1.5">
                {o.swatches.map((c) => (
                  <span
                    key={c}
                    className="w-6 h-6 rounded-full border border-line"
                    style={{ background: c }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}