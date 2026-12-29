/** Canonical WKE identity: the rounded chalk-blue badge from the approved landing page. */
export function BrandMark({ className = "h-7 w-11", tone = "default", label }: {
  className?: string;
  tone?: "default" | "inverse";
  label?: string;
}) {
  const inverse = tone === "inverse";
  return <svg viewBox="0 0 64 44" className={className} data-wke-brand="canonical"
    aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined} focusable="false">
    <rect width="64" height="44" rx="11" fill={inverse ? "#ffffff" : "#226784"} />
    <text x="32" y="29" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="24" fontWeight="800"
      letterSpacing="-1" fill={inverse ? "#226784" : "#ffffff"}>WKE</text>
  </svg>;
}

export function BrandLockup({ className = "", markClassName = "h-7 w-11 shrink-0", tone = "default", compact = false }: {
  className?: string;
  markClassName?: string;
  tone?: "default" | "inverse";
  compact?: boolean;
}) {
  return <span className={`inline-flex min-w-0 items-center gap-2 ${className}`} data-wke-lockup="canonical">
    <BrandMark className={markClassName} tone={tone} label={compact ? "WeKnow English" : undefined} />
    {!compact && <span className="font-serif font-bold tracking-tight">WeKnow English</span>}
  </span>;
}
