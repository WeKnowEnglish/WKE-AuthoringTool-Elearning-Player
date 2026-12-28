import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, House } from "lucide-react";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

const pathname = "/parents";
const title = "Parents | We Know English";
const description =
  "How We Know English works for families: structured English, book a trial with a teacher, then follow your child’s progress — without random screen time.";

export const metadata: Metadata = buildPublicMetadata({ title, description, pathname });

const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: "Home", path: "/" },
  { name: "Parents", path: pathname },
]);

const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]";
const primary = `${focus} inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#226784] px-5 py-3 text-center text-sm leading-snug font-bold text-white hover:bg-[#19536c] sm:text-base`;
const secondary = `${focus} inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold text-[#205b78] underline-offset-4 hover:underline`;

export default function ParentsLandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="min-h-dvh bg-[#f7f5f0] text-[#17354a]">
        <LandingHeader compact />
        <main>
          <section aria-labelledby="family-heading" className={`${shell} grid items-center gap-4 py-5 sm:gap-6 sm:py-12 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] lg:gap-12`}>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wider text-[#205b78] uppercase">For families</p>
              <h1 id="family-heading" className="mt-2 max-w-[17ch] font-serif text-[clamp(2rem,4.6vw,4.125rem)] leading-[1.07] font-bold tracking-tight text-[#142e42]">Build confidence in English.</h1>
              <p className="mt-3 max-w-[40ch] text-[clamp(1rem,1.6vw,1.25rem)] leading-6 text-[#385367] sm:mt-4 sm:leading-relaxed">Independent practice for students, and teacher-guided learning with support for families.</p>
              <div className="mt-4 flex flex-col items-start sm:mt-7 sm:gap-1">
                <TrackedMarketingLink
                  href="/parents/teachers"
                  event="audience_parent_click"
                  eventProps={{ cta: "find_teacher" }}
                  className={`${primary} w-full sm:w-auto`}
                >
                  Find a teacher &amp; book a trial <ArrowRight size={17} aria-hidden="true" />
                </TrackedMarketingLink>
                <TrackedMarketingLink
                  href="/parent/login?next=/parents/teachers"
                  event="audience_parent_click"
                  eventProps={{ cta: "create_account" }}
                  className={secondary}
                >Create a parent account</TrackedMarketingLink>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#526876]">Browse teachers before signing in. Your child doesn’t need a student account to request a first trial.</p>
              <AdultContactForm purpose="parent_classes" placement="families" />
            </div>
            <figure className="min-w-0 rounded-2xl border border-[#d4dedd] bg-white p-2 sm:p-3">
              <div className="relative aspect-video overflow-hidden rounded-xl bg-[#e7eceb] sm:aspect-[16/10]">
                <picture className="absolute inset-0 block">
                  <source media="(max-width: 639px)" srcSet="/brand/product-tour/family-mobile.webp" />
                  <Image src="/brand/product-tour/family.webp" alt="Illustration of a student using a laptop and headphones at home with a parent nearby." fill unoptimized loading="eager" fetchPriority="high" className="object-cover" />
                </picture>
              </div>
              <figcaption className="px-1 pt-2 text-xs font-medium text-[#526876]">Illustrative family learning scene · AI-generated</figcaption>
            </figure>
          </section>

          <section aria-label="Choose your learning journey" className={`${shell} py-3`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <article className="flex items-start gap-3 rounded-xl border border-[#d8e0df] bg-white p-4 sm:p-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#e6eff2] text-[#2e6a83]"><BookOpen size={25} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <h2 className="font-serif text-xl font-bold">Students</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#526876]">Practise English, work on class assignments and use your own learning space.</p>
                  <TrackedMarketingLink href="/students" event="audience_student_click" eventProps={{ cta: "families_student", userRole: "student" }} className={secondary}>Start learning <ArrowRight size={16} aria-hidden="true" /></TrackedMarketingLink>
                </div>
              </article>
              <article className="flex items-start gap-3 rounded-xl border border-[#d8e0df] bg-white p-4 sm:p-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#e9ede3] text-[#4a7053]"><House size={25} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <h2 className="font-serif text-xl font-bold">Parents</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#526876]">Explore teachers accepting trials, and follow class updates once your child is enrolled and linked.</p>
                  <Link href="/parent/login" className={secondary}>Parent portal sign in <ArrowRight size={16} aria-hidden="true" /></Link>
                </div>
              </article>
            </div>
          </section>

          <section aria-labelledby="how-it-works" className={`${shell} pt-5 pb-7`}>
            <h2 id="how-it-works" className="font-serif text-xl font-bold sm:text-2xl">How a trial works</h2>
            <ol className="mt-3 grid gap-2 sm:grid-cols-3 sm:gap-4">
              {[
                { title: "Browse teachers", body: "See teachers who are accepting trials." },
                { title: "Request a trial", body: "Sign in as a parent and choose an open time, if available." },
                { title: "Meet and plan", body: "The teacher confirms the slot. Plan the next learning step together." },
              ].map((step, index) => (
                <li key={step.title} className="flex items-start gap-2 border-b border-[#d8e0df] py-2 sm:border-0">
                  <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e6eff2] text-sm font-bold text-[#205b78]">{index + 1}</span>
                  <div><h3 className="text-sm font-bold">{step.title}</h3><p className="mt-1 text-sm leading-snug text-[#526876]">{step.body}</p></div>
                </li>
              ))}
            </ol>
            <details className="mt-3 border-t border-[#d8e0df] py-2">
              <summary className={`${focus} min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]`}>Already in a class?</summary>
              <p className="text-sm leading-relaxed text-[#526876]">If your child’s teacher invited you by email, sign in with that exact address and open the invitation link to connect to your child’s account.</p>
              <div className="flex flex-wrap gap-x-5">
                <Link href="/parent/login" className={secondary}>Parent portal sign in</Link>
                <Link href="/english-learning-for-kids-at-home" className={secondary}>Home practice ideas</Link>
              </div>
            </details>
          </section>
        </main>
        <SiteFooter compact />
      </div>
    </>
  );
}
