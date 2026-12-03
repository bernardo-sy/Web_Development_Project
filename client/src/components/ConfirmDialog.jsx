export default function ConfirmDialog({
  title,
  message,
  confirmText = "Confirm",
  danger = false,
  onCancel,
  onConfirm,
}) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-panel border border-line text-ink rounded-2xl shadow-xl p-6 w-full max-w-sm space-y-4">
        <h2 className="text-lg font-bold font-serif">{title}</h2>
        {message && <p className="text-sm text-muted">{message}</p>}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-line text-muted hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-white font-semibold ${
              danger ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent-2"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}