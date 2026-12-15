export function Spark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill="#23211f" />
      <path d="M16 5c1 7.2 3.8 10 11 11-7.2 1-10 3.8-11 11-1-7.2-3.8-10-11-11 7.2-1 10-3.8 11-11Z" fill="#c9a24b" />
      <circle cx="23.5" cy="8.5" r="1.6" fill="#f6e7bd" />
    </svg>
  );
}
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <Spark />
      <span className="font-display text-xl font-semibold tracking-tight">Lumi&rsquo;s <span className="italic text-gold-700">Spark</span></span>
    </span>
  );
}
