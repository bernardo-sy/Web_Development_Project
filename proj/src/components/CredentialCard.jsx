export default function CredentialCard({ entry, password, onReveal, onHide, onEdit, onDelete }) {
  const btn = "px-3 py-1 text-sm rounded border";

  return (
    <div className="bg-white rounded-xl shadow p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
      <div className="min-w-0">
        <p className="font-semibold text-slate-800 truncate">{entry.site_name}</p>
        <p className="text-sm text-slate-500 truncate">{entry.account_username}</p>
        <p className="font-mono text-sm mt-1">
          {password !== undefined ? password : "••••••••••"}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {password !== undefined ? (
          <>
            <button onClick={() => navigator.clipboard.writeText(password)} className={btn}>Copy</button>
            <button onClick={onHide} className={btn}>Hide</button>
          </>
        ) : (
          <button onClick={onReveal} className={btn}>Show</button>
        )}
        <button onClick={onEdit} className={btn}>Edit</button>
        <button onClick={onDelete} className={`${btn} text-red-600 border-red-300`}>Delete</button>
      </div>
    </div>
  );
}