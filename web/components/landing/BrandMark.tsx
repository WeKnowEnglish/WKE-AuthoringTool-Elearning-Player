/** Reuses the light-bulb favicon artwork as the public brand mark. */
export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
    <rect width="64" height="64" rx="15" fill="#7000e8" />
    <path d="M32 10a16 16 0 0 0-11 27.6c3 2.8 3 4.4 3 6.4h16c0-2 0-3.6 3-6.4A16 16 0 0 0 32 10Z" fill="#ffe16a" />
    <path d="m27 29 5 5 5-5M32 34v10" fill="none" stroke="#b76a00" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M24 47h16M26 52h12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </svg>;
}
