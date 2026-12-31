import type { Metadata } from "next";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { SITE_NAME } from "@/lib/seo/site";

export const metadata: Metadata = buildPublicMetadata({
  title: "Privacy",
  description: `How ${SITE_NAME} approaches privacy for teachers, students, and families.`,
  pathname: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[var(--landing-page-bg)] text-kid-ink">
      <LandingHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-8">
        <h1 className="text-3xl font-extrabold text-kid-ink">Privacy</h1>
        <p className="mt-4 text-sm font-semibold text-[var(--landing-body-muted)]">
          Last updated: 28 December 2026
        </p>
        <div className="mt-8 space-y-4 text-base font-semibold leading-relaxed text-kid-ink/80">
          <p>
            {SITE_NAME} is an educational platform used by teachers and students. We aim to
            collect only the information needed to run classes, activities, and accounts.
          </p>
          <h2 className="pt-2 text-xl font-extrabold text-kid-ink">What we collect</h2>
          <p>
            Account details (such as email for teachers), class membership, and learning
            activity needed to deliver lessons and progress. Marketing analytics on public
            pages are limited to non-personal event names and coarse product properties
            (for example activity type or CEFR band) — not student names, emails, join codes,
            answers, chat, or audio.
          </p>
          <h2 id="website-analytics" className="pt-2 text-xl font-extrabold text-kid-ink">Optional website analytics</h2>
          <p>
            If you choose “Allow analytics”, Google Analytics collects visits and selected
            resource, teacher-signup and parent-information clicks on selected public adult marketing pages.
            It uses analytics cookies and processes technical visit information, such as
            browser and device information and approximate location. We disable advertising
            personalization, Google signals and automatic form measurement. We do not send
            account details, form entries, full query strings, student answers or classroom
            activity to Google Analytics. Private teacher, student and parent account routes
            and dedicated learner practice pages, as well as preview sites, are excluded. This optional
            choice is intended for adults; browsers with a visible signed-in account cookie are excluded too.
          </p>
          <p>
            Choose “No thanks” to continue without Google Analytics. Earlier declines remain in effect;
            the broader adult marketing scope requires a new opt-in. Your choice is stored
            in this browser for up to 180 days. Use “Analytics preferences” in the footer
            to change it; declining disables collection and clears this site&apos;s Google
            Analytics cookies. Separately, our own service records first-touch referral
            and campaign information and resource-download events to understand acquisition
            and operate downloads. Our first-party teacher acquisition report also records pseudonymous browser milestones (including public activity interaction and download access), signup outcome categories, email confirmation and first saved teacher activity or class. It uses our existing referral cookie and coarse landing, source and device groups; it does not store signup form values, student participation, or raw referring URLs in the funnel. Access to the report is restricted to administrators. These records are separate from Google Analytics consent.
          </p>
          <p>Learn about <a href="https://policies.google.com/technologies/partner-sites" className="font-extrabold underline">Google&apos;s use of information from partner sites</a>.</p>
          <h2 className="pt-2 text-xl font-extrabold text-kid-ink">Adult contact requests and resource access</h2>
          <p>
            Teachers and parents aged 18 or older can optionally request a one-time reply about
            Teacher Beta or English classes. We store the email address you submit, the selected
            purpose, consent date and coarse acquisition source in an administrator-only record.
            If you request a parent class quote, we also store the selected class format, lesson duration and estimated eight-lesson price to respond to your inquiry. We do not collect a child’s name, age or email in this form.
            Submitting this form does not create an account or subscribe you to marketing emails.
            An email used to unlock teaching materials is recorded separately for resource access
            and does not give us permission to contact you. Neither form sends email addresses to
            Google Analytics. You can ask us to withdraw or delete a contact request by email
            using the contact address below.
          </p>
          <h2 className="pt-2 text-xl font-extrabold text-kid-ink">Children</h2>
          <p>
            Student experiences are designed for classroom and home learning under teacher
            or parent guidance. We use high-privacy defaults for marketing measurement and
            avoid collecting unnecessary personal information from children. See also{" "}
            <a href="/child-safety" className="font-extrabold underline">
              Child safety
            </a>
            .
          </p>
          <h2 className="pt-2 text-xl font-extrabold text-kid-ink">Contact</h2>
          <p>
            Privacy questions:{" "}
            <a href="mailto:hello@weknowenglish.online" className="font-extrabold underline">
              hello@weknowenglish.online
            </a>
            .
          </p>
          <p className="text-sm text-[var(--landing-body-muted)]">
            This page describes current product intent. Formal legal counsel review may
            expand or revise these terms as the platform scales across jurisdictions.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
