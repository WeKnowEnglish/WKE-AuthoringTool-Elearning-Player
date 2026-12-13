import { canShowTestimonialSamples } from "@/lib/marketing/testimonial-samples";
import { mediaUrl } from "@/lib/media/public-media-url";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { HomepageAnalytics } from "@/components/landing/HomepageAnalytics";
import { TeacherHomepage } from "@/components/landing/TeacherHomepage";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import {
  resolveLandingRedirectPath,
  shouldSkipLevelLanding,
} from "@/lib/landing/should-skip-landing";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";
import { createClient } from "@/lib/supabase/server";

const description =
  "Teach English with ready-made ESL activities, live online lessons, activity creation, homework and class management. Start with WeKnow English Teacher Beta.";

const organizationDescription =
  "WeKnow English connects ESL teaching materials, activity creation, live online teaching, class management, homework and student responses for primary teachers and tutors.";

export const metadata: Metadata = buildPublicMetadata({
  title: "English Teaching Platform for Teachers",
  description,
  pathname: "/",
  openGraphTitle: "English Teaching Platform for Teachers | WeKnow English",
  openGraphImage: mediaUrl("/landing/primary-mascot.png"),
});

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: "WeKnow English",
      url: SITE_URL,
      description: organizationDescription,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: "WeKnow English",
      description,
      inLanguage: "en",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
  ],
};

export default async function LevelLandingPage({ searchParams }: { searchParams?: Promise<{ view?: string }> }) {
  // Public copy can be reviewed without signing out of a teacher account.
  const reviewHomepage = (await searchParams)?.view === "homepage";
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!reviewHomepage && shouldSkipLevelLanding({ isAuthenticated: Boolean(user) })) {
    const path = resolveLandingRedirectPath(user);

    if (path) {
      redirect(path);
    }

    redirect("/login");
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <HomepageAnalytics />
      <div className="min-h-dvh bg-[var(--landing-page-bg)] text-kid-ink">
        <LandingHeader compact />
        <main>
          <TeacherHomepage showTestimonialSamples={canShowTestimonialSamples({ nodeEnv: process.env.NODE_ENV, deploymentEnv: process.env.WKE_DEPLOYMENT_ENV, appOrigin: process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_ORIGIN })} />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
