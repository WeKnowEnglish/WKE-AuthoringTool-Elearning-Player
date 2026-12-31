import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { PillarBreadcrumbs } from "@/components/marketing/PillarBreadcrumbs";
import { SiteFooter } from "@/components/landing/SiteFooter";
import type { BreadcrumbItem } from "@/lib/seo/json-ld";

export function TrainingPageShell({ breadcrumbs, children }: { breadcrumbs: BreadcrumbItem[]; children: React.ReactNode }) {
  return <div className="min-h-dvh bg-[#f6f7f4] text-[#213c47]">
    <MarketingHeader />
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-8 sm:pt-8">
      <PillarBreadcrumbs items={breadcrumbs} />
      {children}
    </main>
    <SiteFooter />
  </div>;
}
