import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLockup } from "@/components/landing/BrandMark";
import { COUNTRIES, countryPath } from "@/lib/world-explorer/catalog";

export function WorldExplorerShell({ title, countryId, summary, children }: {
  title: string; countryId?: string; summary: string; children?: ReactNode;
}) {
  const src = "/world-explorer-player/index.html" + (countryId ? "?country=" + encodeURIComponent(countryId) : "");
  return <div className="min-h-dvh bg-[#faf8f4] text-[#142e42]">
    <header className="flex min-h-14 items-center justify-between gap-3 border-b border-[#dcded8] px-4 sm:px-8">
      <Link href="/" aria-label="WeKnow English home"><BrandLockup className="text-lg" /></Link>
      <nav aria-label="World Explorer navigation" className="flex items-center gap-4 text-sm font-bold text-[#226784]">
        {countryId && <Link href="/world-explorer">Globe</Link>}
        <Link href="/resources">Resources</Link>
      </nav>
    </header>
    <main>
      <h1 className="sr-only">{title}</h1>
      <section aria-label="Interactive exploration" className="mx-auto max-w-[1600px] border-y border-[#dcded8] bg-[#e6ebe5]">
        <iframe title={countryId ? title + " interactive guide" : "Interactive Earth globe and country lessons"}
          src={src} loading="lazy" className="block h-[calc(100dvh-3.5rem)] min-h-[620px] w-full border-0" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation" />
      </section>
      <section className="mx-auto max-w-6xl px-5 py-7">
        <div className="mb-7 max-w-3xl">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#226784]">World Explorer · Geography in English</p>
          <h2 className="mt-1 font-serif text-2xl font-bold">{title}</h2>
          <p className="mt-2 text-base leading-relaxed text-[#526876]">{summary}</p>
        </div>
        {children}
        <h2 className="mb-3 font-serif text-2xl font-bold">Choose a country</h2>
        <p className="mb-4 text-sm text-[#526876]">All 20 featured countries have interactive chapters and three reading levels. Browse directly without using the globe.</p>
        <ul aria-label="Available country profiles" className="grid grid-cols-2 gap-2 rounded-2xl sm:grid-cols-3 lg:grid-cols-4">
          {COUNTRIES.map(country => <li key={country.id}>
            <Link href={countryPath(country.slug)} className="block rounded-xl border border-[#dcded8] bg-white px-3 py-3 font-bold text-[#226784] hover:border-[#226784] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#226784]" aria-current={countryId === country.id ? "page" : undefined}>
              <span className="flex min-w-0 items-center gap-2">
                {/* Bundled data URI: no external asset requests, correct inherent aspect ratio. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={"data:image/svg+xml;base64," + country.culture.flagBase64} alt={"Flag of " + country.name} width={32} height={24} className="h-6 w-8 shrink-0 rounded-sm object-contain" />
                <span className="min-w-0">{country.name}<span className="block text-xs font-semibold text-[#526876]">{country.region}</span></span>
              </span>
            </Link>
          </li>)}
        </ul>
        <p className="mt-6 text-xs leading-relaxed text-[#526876]">Map: Natural Earth 1:110m (public domain; follows the dataset’s de facto boundaries). Some small islands and states are not shown at this scale. Country labels and borders do not endorse territorial claims. Learning content cites dated population estimates and original reference sources. Flag icons: flag-icons (MIT), normalized classroom icons.</p>
      </section>
    </main>
  </div>;
}
