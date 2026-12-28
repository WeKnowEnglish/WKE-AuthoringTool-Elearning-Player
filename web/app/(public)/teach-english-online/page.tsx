import type { Metadata } from "next";
import Link from "next/link";
import { AuthorByline } from "@/components/marketing/AuthorByline";
import { LessonPlanDownloadGate } from "@/components/marketing/LessonPlanDownloadGate";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { PillarCtaRow } from "@/components/marketing/PillarCtaRow";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";

const pathname = "/teach-english-online";
const title = "How to Teach English Online to Kids: 45-Minute Group Lesson";
const description =
  "Plan a 45-minute small-group online ESL lesson for children, with speaking turns, an example language task, a learning check and a practical homework follow-up.";

export const metadata: Metadata = buildPublicMetadata({
  title,
  description,
  pathname,
});

const breadcrumbs = [
  { name: "Home", path: "/" },
  { name: "Teach English online", path: pathname },
];

const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs);

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: title,
  description,
  author: {
    "@type": "Person",
    name: "Brady Myers",
    url: `${SITE_URL}/about`,
  },
  publisher: {
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
  },
  datePublished: "2026-07-27",
  dateModified: "2026-12-28",
  mainEntityOfPage: `${SITE_URL}${pathname}`,
};

export default function TeachEnglishOnlinePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <MarketingPageShell breadcrumbs={breadcrumbs}>
        <AuthorByline
          reviewStatus="editor-reviewed"
          datePublished="27 July 2026"
          dateModified="28 December 2026"
        />
        <h1>How to teach English online to kids: a 45-minute small-group lesson</h1>
        <p>
          Teaching English online to kids works when the lesson has a clear language goal, fast
          participation, and a path for practice after class — not when the hour is a long
          lecture through a webcam.
        </p>
        <p>
          This guide walks through a practical workflow:{" "}
          <strong>create → teach live → assign → practise → review</strong>. Below you
          can also download ready-made{" "}
          <Link href="/resources/lesson-plans">ESL mini-series lesson plans</Link> for online
          classes. For the wider tool landscape, see{" "}
          <Link href="/articles/what-is-edtech">What is EdTech?</Link>. Parents supporting home
          learning should also see{" "}
          <a href="/english-learning-for-kids-at-home">
            English learning for kids at home
          </a>
          .
        </p>

        <p>Looking for the tools behind this workflow? Explore the <Link href="/english-teaching-platform">WeKnow English teaching platform</Link>, including live lessons, activity creation, class management and homework.</p>

        <h2>What good online English looks like for kids</h2>
        <ul>
          <li>Short activity cycles, not long monologues</li>
          <li>Visible models and repetition with variation</li>
          <li>Low-friction ways to join and take turns</li>
          <li>Movement between listen → say → play → show understanding</li>
          <li>Homework that continues the same language target from class</li>
        </ul>

        <h2>The connected workflow</h2>
        <h3>1. Create once</h3>
        <p>
          Build an interactive activity around one clear objective (for example, asking about
          hobbies with <em>Do you…?</em> / <em>I…</em>). Include target language, quick visuals,
          and a practice task with more than one attempt.
        </p>
        <h3>2. Teach live</h3>
        <p>
          Warm up with known language, present the target with clear models, run controlled
          practice, check understanding with a quick interactive task, then preview homework so
          students know what “done” looks like.
        </p>
        <h3>3. Assign homework</h3>
        <p>
          Send the same activity or a tight sibling task. Good online homework for kids has a
          visible finish line and can be completed in 10–20 minutes without a parent re-teaching
          the grammar point.
        </p>
        <h3>4. Guide independent practice</h3>
        <p>
          Between lessons, learners need spaced repetition. Point families to{" "}
          <a href="/esl-activities-for-kids">ESL activities for kids</a> or your assigned links
          — not random browsing.
        </p>
        <h3>5. Review progress</h3>
        <p>
          Before the next live class, check who completed practice, which items caused errors,
          and whether the objective is ready to extend or needs reteaching.
        </p>

        <h2>A practical 45-minute online ESL lesson for 1–3 learners</h2>
        <p><strong>Example objective:</strong> learners can ask for one item at a market and respond using a short, polite exchange. Choose four to six familiar food words. Have the <Link href="/resources/fruit-and-vegetables">At the Market classroom pack</Link> or a few pictures ready, then display a model question and answer.</p>
        <p>With three learners, rotate the roles of customer, shopkeeper and listener, so everyone has a reason to speak or listen. For one learner, take the shopkeeper role yourself. Adjust timings for age and language level rather than treating this as the only way to teach.</p>
        <div className="not-prose overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-kid-ink/20">
                <th className="py-2 pr-4 font-extrabold">Phase</th>
                <th className="py-2 pr-4 font-extrabold">Time</th>
                <th className="py-2 font-extrabold">What happens</th>
              </tr>
            </thead>
            <tbody className="font-semibold text-kid-ink/80">
              <tr className="border-b border-kid-ink/10">
                <td className="py-2 pr-4">Connect</td>
                <td className="py-2 pr-4">5 min</td>
                <td className="py-2">Greet each learner and check audio; ask what food they know</td>
              </tr>
              <tr className="border-b border-kid-ink/10">
                <td className="py-2 pr-4">Warm-up</td>
                <td className="py-2 pr-4">5 min</td>
                <td className="py-2">Name familiar produce; use a short word chain</td>
              </tr>
              <tr className="border-b border-kid-ink/10">
                <td className="py-2 pr-4">Present</td>
                <td className="py-2 pr-4">7 min</td>
                <td className="py-2">Model &quot;Can I have an apple, please?&quot; and a short reply</td>
              </tr>
              <tr className="border-b border-kid-ink/10">
                <td className="py-2 pr-4">Practice</td>
                <td className="py-2 pr-4">10 min</td>
                <td className="py-2">Choose or name pictures; rehearse questions with a partner</td>
              </tr>
              <tr className="border-b border-kid-ink/10">
                <td className="py-2 pr-4">Speak</td>
                <td className="py-2 pr-4">10 min</td>
                <td className="py-2">Rotate customer, shopkeeper and listener in a short role-play</td>
              </tr>
              <tr className="border-b border-kid-ink/10">
                <td className="py-2 pr-4">Check</td>
                <td className="py-2 pr-4">5 min</td>
                <td className="py-2">Each learner asks for a different item and responds once</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Assign</td>
                <td className="py-2 pr-4">3 min</td>
                <td className="py-2">Model the follow-up task; the learner explains what to do</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p><strong>Support:</strong> leave the question frame and two picture choices visible. For more challenge, ask a learner to offer a substitute when an item is unavailable. If a microphone fails, let the learner choose a picture or type a short response, then return to oral practice when audio works.</p>
        <p><strong>After class:</strong> use the <Link href="/resources/fruit-and-vegetables/market-practice">free Market digital activities</Link> to revisit the same language. Ask a student to make one new request at the next meeting; completing a quiz is not proof of independent speaking.</p>
        <p>Want the full three-lesson sequence rather than a single lesson? Read the <Link href="/resources/lesson-plans/a1-fruits-and-vegetables">Fruits and Vegetables A1 lesson plans</Link>, or use the <Link href="/articles/create-esl-vocabulary-activities">vocabulary activity creation guide</Link> to prepare practice from your own words.</p>
        <LessonPlanDownloadGate />

        <h2>How We Know English fits this workflow</h2>
        <p>
          Prepare activity content, teach it during a live lesson, assign follow-up practice and look at responses from your class. Choose the tools that fit the objective and check the available options in your account. Browse ready-to-use practice on{" "}
          <a href="/esl-activities-for-kids">ESL activities for kids</a>.
        </p>

        <PillarCtaRow
          primaryHref="/esl-activities-for-kids"
          primaryLabel="Explore free activities"
          secondaryHref="/teacher/signup"
          secondaryLabel="Start free Teacher Beta"
        />
      </MarketingPageShell>
    </>
  );
}
