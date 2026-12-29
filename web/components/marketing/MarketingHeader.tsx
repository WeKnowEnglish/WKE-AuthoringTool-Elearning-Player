import { BrandLockup } from "@/components/landing/BrandMark";
import Link from "next/link";

const linkClass =
  "text-sm font-bold text-kid-ink underline-offset-2 hover:underline";

export function MarketingHeader() {
  return (
    <header className="border-b border-kid-ink/10 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-kid-ink">
          <BrandLockup />
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Link href="/articles" className="inline-flex min-h-11 items-center justify-center px-2 text-sm font-bold">Articles</Link>
          <Link href="/resources" className="inline-flex min-h-11 items-center justify-center px-2 text-sm font-bold">Free resources</Link>
          <Link href="/parents" className={linkClass}>
            Parents
          </Link>
          <Link href="/students" className={linkClass}>
            Student sign in
          </Link>
          <Link href="/login?portal=teacher" className={linkClass}>
            Teacher sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
