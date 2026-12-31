export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-white/10" />
        <div className="h-4 w-80 rounded-lg bg-white/5" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-xl border border-white/5 bg-card-bg p-4" />
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="h-48 rounded-xl border border-white/5 bg-card-bg" />
        <div className="h-48 rounded-xl border border-white/5 bg-card-bg" />
      </div>

      <div className="h-64 rounded-xl border border-white/5 bg-card-bg" />
    </div>
  );
}
