export default function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_#e0e7ff,_#f8fafc_50%)] px-4">
      <div className="w-full max-w-3xl space-y-4 rounded-2xl border border-white/70 bg-white/85 p-6 shadow-sm backdrop-blur">
        <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
        </div>
        <div className="h-36 animate-pulse rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}
