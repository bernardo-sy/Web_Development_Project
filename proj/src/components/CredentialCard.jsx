import { useState } from "react";
import { Eye, EyeOff, Copy, Check, Pencil, Trash2 } from "lucide-react";
 
export default function CredentialCard({ entry, password, onReveal, onHide, onEdit, onDelete }) {
  const [copied, setCopied] = useState(false);
  const revealed = password !== undefined;
 
  const btn =
    "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-line text-muted hover:text-white hover:bg-panel-2 transition";
 
  function copy() {
    navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
 
  return (
    <div className="bg-panel-2/60 border border-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-accent/20 text-accent-2 font-serif font-bold text-lg flex items-center justify-center shrink-0">
          {entry.site_name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-semibold truncate">{entry.site_name}</p>
          <p className="text-sm text-muted truncate">{entry.account_username}</p>
          <p className={`font-mono text-sm mt-1 break-all ${revealed ? "text-gold" : "text-muted"}`}>
            {revealed ? password : "••••••••••"}
          </p>
        </div>
      </div>
 
      <div className="flex flex-wrap gap-2">
        {revealed ? (
          <>
            <button onClick={copy} className={btn}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button onClick={onHide} className={btn}>
              <EyeOff size={14} /> Hide
            </button>
          </>
        ) : (
          <button onClick={onReveal} className={btn}>
            <Eye size={14} /> Show
          </button>
        )}
        <button onClick={onEdit} className={btn}>
          <Pencil size={14} /> Edit
        </button>
        <button
          onClick={onDelete}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-red-500/40 text-red-300 hover:bg-red-500/10 transition"
        >
          <Trash2 size={14} /> Delete
        </button>
      </div>
    </div>
  );
}
 