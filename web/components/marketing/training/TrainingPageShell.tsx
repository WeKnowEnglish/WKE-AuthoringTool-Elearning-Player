import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { PillarBreadcrumbs } from "@/components/marketing/PillarBreadcrumbs";
import { BrandLockup } from "@/components/landing/BrandMark";
import { SiteFooter } from "@/components/landing/SiteFooter";
import type { BreadcrumbItem } from "@/lib/seo/json-ld";

export function TrainingPageShell({ breadcrumbs, children, lesson = false }: { breadcrumbs: BreadcrumbItem[]; children: React.ReactNode; lesson?: boolean }) {
  return <div className="min-h-dvh bg-[#f6f7f4] text-[#213c47]">
    {lesson ? <><div className="hidden sm:block"><MarketingHeader /></div><header className="flex min-h-14 items-center justify-between gap-2 border-b border-[#d2e1df] bg-white px-4 sm:hidden"><Link href="/" className="flex items-center gap-2 font-serif text-base font-bold text-[#193d52]"><BrandLockup markClassName="h-7 w-10 shrink-0" /></Link><span className="text-xs font-semibold text-[#4e6a6a]">Training</span></header></> : <MarketingHeader />}
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-8 sm:pt-8">
      {lesson ? <nav aria-label="Breadcrumb" className="mb-5 hidden text-sm font-semibold text-[#45616f] sm:block"><ol className="flex flex-wrap items-center gap-1.5">{breadcrumbs.map((item, i) => <li key={item.path} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden="true">/</span>}{i === breadcrumbs.length - 1 ? <span>{item.name}</span> : <a href={item.path} className="hover:underline">{item.name}</a>}</li>)}</ol></nav> : <PillarBreadcrumbs items={breadcrumbs} />}
      {children}
    </main>
    <SiteFooter />
  </div>;
}
