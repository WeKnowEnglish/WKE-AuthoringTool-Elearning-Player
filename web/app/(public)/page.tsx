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
  openGraphTitle: "An Online ESL Classroom Built for Teachers | WeKnow English",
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
      <div className="min-h-dvh bg-[#f7f5f0] pb-[calc(4rem_+_env(safe-area-inset-bottom))] text-[#17354a]">
        <LandingHeader compact />
        <main>
          <TeacherHomepage />
        </main>
        <SiteFooter compact condensed />
      </div>
    </>
  );
}
