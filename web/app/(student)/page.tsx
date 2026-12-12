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
  "Try a free picture quiz, find editable ESL lesson plans, and assign ready-made English practice for primary learners with WeKnow English.";

const organizationDescription =
  "WeKnow English helps primary teachers and tutors find ESL activities and lesson plans, assign practice, and review student responses.";

export const metadata: Metadata = buildPublicMetadata({
  title: "Ready-to-Use ESL Activities for Teachers",
  description,
  pathname: "/",
  openGraphTitle: "Ready-to-Use ESL Activities for Teachers | WeKnow English",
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
          <TeacherHomepage />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
