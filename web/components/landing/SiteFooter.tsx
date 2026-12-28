import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { SITE_NAME } from "@/lib/seo/site";
import { AnalyticsPreferences } from "@/components/marketing/TeacherAnalytics";

const FOOTER_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/child-safety", label: "Child safety" },
  { href: "/grammar", label: "Grammar" },
] as const;

const GUIDE_LINKS = [
  { href: "/english-teaching-platform", label: "English teaching platform" },
  { href: "/articles/no-prep-english-games", label: "No-prep English games" },
  { href: "/esl-activities-for-kids", label: "ESL activities for kids" },
  { href: "/teach-english-online", label: "Teach English online" },
  { href: "/english-learning-for-kids-at-home", label: "English learning at home" },
  { href: "/articles", label: "Teaching articles" },
  { href: "/resources", label: "Free lesson plans" },
] as const;

const ACCESS_LINKS = [
  { href: "/parents", label: "Parents" },
  { href: "/students", label: "Student sign in" },
  { href: "/login?portal=teacher", label: "Teacher sign in" },
] as const;

export function SiteFooter({ compact = false, condensed = false }: { compact?: boolean; condensed?: boolean } = {}) {
  if (compact && condensed) return <footer className="border-t border-[#d8e0df] bg-[#faf8f4] text-[#36566a]">
    <div className="mx-auto max-w-[1320px] px-4 py-2 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-serif text-base font-bold text-[#142e42]"><span aria-hidden="true" className="rounded-md bg-[#226784] px-2 py-1 font-sans text-xs font-extrabold text-white">WKE</span>{SITE_NAME}</Link>
        <AnalyticsPreferences light />
      </div>
      <details className="border-t border-[#d8e0df]">
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold">Site links &amp; policies</summary>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[{heading:"Site information",links:FOOTER_LINKS},{heading:"Teaching guides",links:GUIDE_LINKS},{heading:"Account access",links:ACCESS_LINKS}].map(group => <nav key={group.heading} aria-label={group.heading} className="grid content-start"><p className="text-xs font-bold uppercase">{group.heading}</p>{group.links.map(link => <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#236580]">{link.label}</Link>)}</nav>)}
        </div>
      </details>
      <p className="text-xs text-[#526876]">© {new Date().getFullYear()} {SITE_NAME}</p>
    </div>
  </footer>;
  if (compact) {
    return (
      <footer className="border-t border-[#d8e0df] bg-[#faf8f4] text-[#36566a]">
        <div className="mx-auto max-w-[1320px] px-4 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/" className="flex min-h-11 items-center gap-2 font-serif text-lg font-bold text-[#142e42]">
              <span aria-hidden="true" className="rounded-md bg-[#226784] px-2 py-1 font-sans text-xs font-extrabold text-white">WKE</span>{SITE_NAME}
            </Link>
            <nav aria-label="Site information" className="flex flex-wrap items-center gap-x-4 gap-y-0">
              {FOOTER_LINKS.map(link => <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-xs font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#236580]">{link.label}</Link>)}
            </nav>
          </div>
          <nav aria-label="Teaching guides" className="flex flex-wrap gap-x-4">
            {GUIDE_LINKS.map(link => <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#236580]">{link.label}</Link>)}
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-x-4 text-xs">
            <nav aria-label="Account access" className="flex flex-wrap gap-x-4">
              {ACCESS_LINKS.map(link => <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#236580]">{link.label}</Link>)}
            </nav>
            <AnalyticsPreferences light />
          </div>
          <p className="text-xs text-[#526876]">© {new Date().getFullYear()} {SITE_NAME}. Built for online classes.</p>
        </div>
      </footer>
    );
  }
  return (
    <footer className="border-t-4 border-kid-ink bg-[#0f172a] text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-8 sm:px-8 sm:py-10 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <p className="flex items-center gap-2 text-lg font-extrabold"><BrandMark />{SITE_NAME}</p>
          <p className="mt-2 max-w-sm text-sm font-semibold leading-relaxed text-white/70">
            Teaching materials, activity creation, live lessons, homework and class
            management. Connect your teaching day with WeKnow English.
          </p>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-white/50">
            Guides
          </p>
          <ul className="mt-3 space-y-2">
            {GUIDE_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm font-bold text-white/85 underline-offset-2 hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-white/50">
            Trust &amp; info
          </p>
          <ul className="mt-3 space-y-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm font-bold text-white/85 underline-offset-2 hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-white/50">
            Access
          </p>
          <ul className="mt-3 space-y-2">
            {ACCESS_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm font-bold text-white/85 underline-offset-2 hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs font-semibold text-white/50 sm:px-8">
        © {new Date().getFullYear()} {SITE_NAME}. Built for online classes.
        <div><AnalyticsPreferences /></div>
      </div>
    </footer>
  );
}
