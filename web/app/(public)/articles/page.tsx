import Link from "next/link";
import { BookOpen, ArrowUpRight } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { listResourceArticles } from "@/lib/resources/load-articles";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const metadata = buildPublicMetadata({ title: "English Teaching Articles and Classroom Ideas", description: "Practical English teaching ideas, classroom games, and guides from WeKnow English. Find an idea for your next lesson and resources to put it into practice.", pathname: "/articles" });

export default function ArticlesPage() {
  const articles = listResourceArticles();
  return <MarketingPageShell breadcrumbs={[{ name: "Home", path: "/" }, { name: "Articles", path: "/articles" }]}>
    <div className="rounded-3xl border border-violet-200 bg-violet-50 p-6 sm:p-8">
      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-violet-800"><BookOpen size={18} aria-hidden="true" /> Ideas for your next lesson</p>
      <h1 className="mt-4">English teaching articles</h1>
      <p>Practical games, teaching ideas, and thoughtful ways to use technology. Choose an idea that fits your learners, then make it your own.</p>
    </div>
    <aside className="mt-6 rounded-2xl border border-teal-200 bg-teal-50 p-5"><h2 className="!mt-0">Free teacher training</h2><p>Start with a practical beginner module on teaching ESL and build your own teaching portfolio.</p><Link href="/teacher-training">Explore the Teacher Learning Portal →</Link></aside>
    <section className="mt-8" aria-label="Teaching articles">
      <Link href="/articles/warm-up-activities-for-any-classroom" className="mb-5 block rounded-2xl border border-violet-200 bg-violet-50 p-6 !no-underline">
        <span className="text-xs font-extrabold uppercase tracking-wider text-violet-800">New review copy · 2–5 minute activities</span>
        <h2 className="!mt-3">Warm-up activities for any classroom</h2>
        <p>Eight short openings with instructions, examples and matching School Things and Animals packs.</p>
        <span className="mt-4 inline-flex min-h-11 items-center font-extrabold">Read the article →</span>
      </Link>
      <Link href="/articles/no-prep-english-games" className="block rounded-2xl border border-teal-200 bg-teal-50 p-6 !no-underline">
        <span className="text-xs font-extrabold uppercase tracking-wider text-teal-800">Classroom games · online and offline</span>
        <h2 className="!mt-3">11 no-prep and low-prep English games for kids</h2>
        <p>Games from Brady’s classroom collection, with instructions, language support, and quick checks for understanding.</p>
        <span className="mt-4 inline-flex items-center gap-2 font-extrabold text-teal-900">Read the guide <ArrowUpRight size={18} aria-hidden="true" /></span>
      </Link>
      <Link href="/articles/create-esl-vocabulary-activities" className="mt-5 block rounded-2xl border border-teal-200 bg-teal-50 p-6 !no-underline">
        <span className="text-xs font-extrabold uppercase tracking-wider text-teal-800">Vocabulary teaching workflow</span>
        <h2 className="!mt-3">How to create ESL vocabulary activities from one word list</h2>
        <p>Work through six food words, three kinds of digital practice and one speaking task, then see the guided teacher workspace.</p>
        <span className="mt-4 inline-flex items-center font-extrabold">Read the guide</span>
      </Link>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{articles.map(article => <Link key={article.slug} href={article.pathname} className="block rounded-2xl border border-slate-200 bg-white p-6 !no-underline">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Teaching with technology</span>
        <h2 className="!mt-3 !text-xl">{article.title}</h2><p className="!text-sm">{article.description}</p>
        <span className="mt-4 inline-block font-extrabold">Read article →</span>
      </Link>)}</div>
    </section>
    <aside className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6"><h2 className="!mt-0">Looking for materials to use?</h2><p>Browse our free, editable A1–A2 lesson-plan mini-series.</p><Link href="/resources">Get free teaching resources →</Link></aside>
  </MarketingPageShell>;
}
