import { mediaUrl } from "@/lib/media/public-media-url";
import Image from "next/image";
import Link from "next/link";
import { TrackedMarketingLink } from "./HomepageAnalytics";

const button = "inline-flex min-h-12 items-center justify-center rounded-xl bg-violet-700 px-5 py-3 text-center font-bold text-white hover:bg-violet-800 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-violet-700";
const section = "mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16";
const starters = [
  { title: "Daily routines", image: "mias-morning-cast-v1.webp", objective: "Name familiar morning actions and use them in a simple sentence.", example: "I get up. I eat breakfast. What do you do next?" },
  { title: "Hobbies", image: "hobbies-listening-cast-v1.webp", objective: "Recognise hobby vocabulary and talk about things you like doing.", example: "I like drawing. What do you like?" },
  { title: "Picture vocabulary", image: "cover-and-explore-cast-v1.webp", objective: "Connect useful English words to pictures, then practise remembering them.", example: "Look, name it, cover it. Can you remember the word?" },
];
const steps = [
  ["Choose an activity", "Browse the WKE Library for a topic and level that fit your learners. Preview the material and save a starter to your activities."],
  ["Bring your class", "Create a class and share its invitation or join code. Students use their own accounts to join you."],
  ["Assign and review", "Assign practice to your class, check student responses, and use what you notice to choose the next activity."],
];
const questions = [
  ["Who is Teacher Beta for?", "Primary English teachers and independent tutors who want to try ready-made practice with their own learners. Start with one activity that matches your class."],
  ["Do I need to build an activity first?", "You can begin with a starter from the WKE Library. Preview it, save it to your activities, and use the class assignment flow when you are ready."],
  ["How do my students join?", "Share your class invitation or six-character class code. Students can create an account with a username and a six-digit secret code, then join your class."],
  ["Can I return to an existing account?", "Yes. Use Teacher sign in. If you received an account setup invitation, open that link to choose your password. The sign-in page also offers password recovery."],
];

export function TeacherHomepage() {
  return <>
    <section className="border-b border-violet-100 bg-gradient-to-br from-violet-50 via-white to-teal-50">
      <div className={`${section} grid items-center gap-9 lg:grid-cols-2`}>
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-teal-800">For primary English teachers and tutors</p>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-5xl">Assign ready-made English activities.<span className="mt-2 block text-violet-700">Start teaching sooner.</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-700">Find useful practice for your learners, bring your class, and see how they respond—without building every activity from scratch.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "homepage_beta", userRole: "teacher" }} className={button}>Explore teacher Beta</TrackedMarketingLink>
            <a href="#starter-activities" className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 bg-white px-5 py-3 font-bold text-slate-800 hover:bg-slate-50">See activity examples ↓</a>
          </div>
          <p className="mt-5 text-sm text-slate-600">Already have an account? <Link href="/login?portal=teacher" className="font-bold underline underline-offset-4">Teacher sign in</Link></p>
          <p className="mt-5 rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-950"><strong>Teacher Beta signup is open.</strong> Confirm your email to get started. No application review is needed.</p>
        </div>
        <figure className="overflow-hidden rounded-3xl border border-violet-200 bg-white shadow-lg">
          <div className="relative aspect-[4/3]"><Image src={mediaUrl("/wke-library/covers/mias-morning-cast-v1.webp")} alt="Illustrated learners exploring a morning-routine activity" fill priority sizes="(max-width: 1024px) 100vw, 520px" className="object-cover" /></div>
          <figcaption className="p-5"><p className="text-xs font-bold uppercase tracking-widest text-violet-700">A starting point for your next lesson</p><p className="mt-2 text-xl font-bold text-slate-950">Familiar topics. Useful English. A clear next step.</p><p className="mt-2 text-sm leading-relaxed text-slate-600">Use pictures and short practice to help learners recognise words, try a sentence, and show what they understand.</p></figcaption>
        </figure>
      </div>
    </section>

    <section id="starter-activities" className={`${section} scroll-mt-5`} aria-labelledby="starters-heading">
      <p className="text-sm font-bold uppercase tracking-widest text-teal-800">Start with their world</p>
      <h2 id="starters-heading" className="mt-2 text-3xl font-extrabold tracking-tight">One useful activity is enough to begin.</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">Explore eight themed collections in the WKE Library. These examples show how a familiar topic can become a small, purposeful piece of English practice.</p>
      <div className="mt-7 grid gap-5 md:grid-cols-3">{starters.map(item => <article key={item.title} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="relative aspect-[16/10]"><Image src={mediaUrl(`/wke-library/covers/${item.image}`)} alt={`${item.title} activity illustration`} fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover" /></div>
        <div className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-teal-800">Library topic example</p><h3 className="mt-2 text-xl font-bold">{item.title}</h3><p className="mt-3 leading-relaxed text-slate-700">{item.objective}</p><p className="mt-3 border-l-2 border-violet-300 pl-3 text-sm leading-relaxed text-slate-600">{item.example}</p></div>
      </article>)}</div>
      <p className="mt-6 text-sm text-slate-600">Sign in to preview the full activities and choose a suitable starter for your class.</p>
      <Link href="/login?portal=teacher&next=%2Fteacher%2Factivity-builder%2Flibrary" className="mt-3 inline-block font-bold text-violet-700 underline underline-offset-4">Open the WKE Library →</Link>
    </section>

    <section className="border-y border-slate-200 bg-white" aria-labelledby="workflow-heading"><div className={section}>
      <h2 id="workflow-heading" className="text-3xl font-extrabold tracking-tight">From a ready-made activity to your own class.</h2>
      <div className="mt-8 grid gap-7 md:grid-cols-3">{steps.map(([title,body],i)=><div key={title}><span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-800">{i+1}</span><h3 className="mt-4 text-xl font-bold">{title}</h3><p className="mt-3 leading-relaxed text-slate-600">{body}</p></div>)}</div>
      <p className="mt-8 max-w-3xl leading-relaxed text-slate-700">Your first lesson is a chance to learn about your students, too. Notice which words they recognise, where they need help, and what to practise together next.</p>
    </div></section>

    <section className={section} aria-labelledby="guides-heading">
      <p className="text-sm font-bold uppercase tracking-widest text-teal-800">Ready for your next English lesson</p>
      <h2 id="guides-heading" className="mt-2 text-3xl font-extrabold tracking-tight">Teaching ideas with a practical next step.</h2>
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border border-violet-200 bg-violet-50 p-6"><p className="text-xs font-bold uppercase tracking-widest text-violet-700">New guide · editorial preview</p><h3 className="mt-3 text-2xl font-bold">11 no-prep and low-prep English games for kids</h3><p className="mt-3 leading-relaxed text-slate-700">Classroom games from Brady’s teaching collection, with online and offline instructions, language support, and quick checks for understanding.</p><Link href="/resources/no-prep-english-games" className="mt-5 inline-block font-bold text-violet-800 underline underline-offset-4">Read the draft guide →</Link></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6"><p className="text-xs font-bold uppercase tracking-widest text-teal-800">Existing teacher guide</p><h3 className="mt-3 text-2xl font-bold">Teaching English online to children</h3><p className="mt-3 leading-relaxed text-slate-700">Plan a lesson around participation, useful language, and practice after class. Explore the guide and downloadable lesson-plan mini-series.</p><Link href="/teach-english-online" className="mt-5 inline-block font-bold text-violet-800 underline underline-offset-4">Explore the teaching guide →</Link></article>
      </div>
    </section>

    <section className="bg-teal-50" aria-labelledby="approach-heading"><div className={section}>
      <h2 id="approach-heading" className="text-3xl font-extrabold tracking-tight">Built around the decisions teachers make every day.</h2>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-700">WeKnow English is built by Brady Myers, an English teacher and curriculum designer. The aim is straightforward: help teachers spend less time assembling materials and more time noticing what their learners need.</p>
      <p className="mt-4 max-w-3xl leading-relaxed text-slate-700">Teacher Beta is an opportunity to try the materials with your own class and tell us what helps. Start small, use your professional judgement, and help shape what comes next.</p>
      <Link href="/about" className="mt-5 inline-block font-bold text-teal-900 underline underline-offset-4">Read about our approach →</Link>
    </div></section>

    <section className={section} aria-labelledby="questions-heading"><h2 id="questions-heading" className="text-3xl font-extrabold tracking-tight">Before you bring your class</h2><div className="mt-6 max-w-3xl divide-y divide-slate-200">{questions.map(([q,a])=><details key={q} className="py-4"><summary className="cursor-pointer text-lg font-bold">{q}</summary><p className="mt-3 leading-relaxed text-slate-600">{a}</p></details>)}</div></section>

    <section className="bg-slate-950 text-white"><div className={`${section} text-center`}><h2 className="text-3xl font-extrabold tracking-tight">Bring one activity to your next lesson.</h2><p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">Choose a topic your learners know. Give them a useful next step. See what they can do.</p><Link href="/teacher/signup" className={`${button} mt-7`}>Try teacher Beta</Link><p className="mt-5 text-sm text-slate-300"><Link href="/login?portal=teacher" className="underline underline-offset-4">Returning teacher? Sign in</Link></p><p className="mt-7 text-sm text-slate-400">Here as a student or parent? <Link href="/students" className="text-white underline">Student access</Link> · <Link href="/parents" className="text-white underline">Parent information</Link></p></div></section>
  </>;
}

