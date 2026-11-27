export default function StatCard({ icon: Icon, color, label, value }) {
  return (
    <div className="bg-panel-2/60 border border-line rounded-2xl p-4 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="text-xl font-bold font-serif text-white truncate">{value}</p>
      </div>
    </div>
  );
}