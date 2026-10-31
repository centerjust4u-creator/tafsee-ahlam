export function PageLoading() {
  return (
    <div className="container-x grid min-h-[50dvh] place-items-center py-20" role="status" aria-live="polite">
      <div className="grid justify-items-center gap-4">
        <span className="relative block h-14 w-14">
          <span className="absolute inset-0 animate-ping rounded-full bg-gold-400/20" />
          <span className="absolute inset-2 rounded-full border-2 border-gold-400/40 border-t-gold-300 animate-spin" />
        </span>
        <span className="text-sm text-mist-400">جارٍ التحميل…</span>
      </div>
    </div>
  );
}
