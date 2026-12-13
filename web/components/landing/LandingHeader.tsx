import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { LandingIcon } from "@/components/landing/LandingIcon";

const solidClass =
  "inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-kid-ink/30 bg-white px-3 py-2 text-sm font-bold text-kid-ink transition-[transform,background-color] [touch-action:manipulation] hover:bg-neutral-50 active:scale-[0.97] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-kid-ink";

/**
 * Persistent utility header — student access stays above the fold on mobile and desktop.
 */
const compactLink = "inline-flex min-h-11 items-center rounded-lg px-1.5 text-xs font-bold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 hover:text-violet-800 sm:px-2.5 sm:text-sm";

function CompactHomepageHeader() {
  return (
    <header className="border-b border-violet-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 py-1 sm:px-8 sm:py-2">
        <Link href="/" aria-label="WeKnow English home" className="inline-flex min-h-11 items-center gap-2 text-base font-extrabold tracking-tight text-slate-950 focus-visible:outline-2 focus-visible:outline-violet-700 sm:text-xl"><BrandMark className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />WeKnow English</Link>
        <nav
          aria-label="Main navigation"
          className="order-last flex w-full flex-wrap items-center gap-x-1.5 border-t border-violet-100 sm:order-none sm:ml-auto sm:w-auto sm:gap-x-1 sm:border-0"
        >
          <Link href="/english-teaching-platform" className={compactLink}>For teachers</Link>
          <Link href="/resources" className={compactLink}>Free resources</Link>
          <Link href="/articles" className={compactLink}>Articles</Link>
          <Link href="/parents" className={compactLink}>Parents</Link>
          <Link href="/login?portal=teacher" className={compactLink}>Teacher sign in</Link>
        </nav>
        <Link href="/students" className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-extrabold text-violet-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 hover:bg-violet-50 sm:text-sm">
          Student sign in
        </Link>
      </div>
    </header>
  );
}

export function LandingHeader({ compact = false }: { compact?: boolean } = {}) {
  if (compact) return <CompactHomepageHeader />;
  return (
    <header className="border-b border-kid-ink/10 bg-[var(--landing-page-bg)]">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-extrabold tracking-tight text-kid-ink sm:text-2xl">
            WeKnow English
          </p>
          <Link href="/login?portal=teacher" className={`${solidClass} sm:hidden`}>
            <LandingIcon name="graduation" size={16} />
            Teacher
          </Link>
        </div>
        <nav
          aria-label="Main navigation"
          className="mt-3 grid grid-cols-2 gap-2 sm:mt-0 sm:flex sm:flex-wrap sm:items-center sm:justify-end"
        >
          <Link href="/articles" className="inline-flex min-h-11 items-center justify-center px-2 text-sm font-bold">Articles</Link>
          <Link href="/resources" className="inline-flex min-h-11 items-center justify-center px-2 text-sm font-bold">Free resources</Link>
          <Link href="/parents" className={`${solidClass} justify-center sm:border-0 sm:bg-transparent sm:px-2.5`}>
            Parents
          </Link>
          <Link href="/students" className={`${solidClass} justify-center sm:border-0 sm:bg-transparent sm:px-2.5`}>
            <LandingIcon name="user" size={16} />
            Student sign in
          </Link>
          <span className="hidden sm:inline-flex">
            <Link href="/login?portal=teacher" className={solidClass}>
              <LandingIcon name="graduation" size={16} />
              Teacher sign in
            </Link>
          </span>
        </nav>
      </div>
    </header>
  );
}
