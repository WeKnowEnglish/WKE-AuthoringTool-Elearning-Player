import { mediaUrl } from "@/lib/media/public-media-url";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Lightbulb, MessageCircle, Target } from "lucide-react";
import ReactMarkdown from "react-markdown";
import styles from "./ClassroomGamesArticle.module.css";

type Section = { title: string; body: string; number?: number };

// Keep the editable Markdown as the source; layout is independent of its copy.
function sectionsFromMarkdown(markdown: string) {
  const [intro, ...parts] = markdown.split(/^## /m);
  const sections: Section[] = parts.map((part) => {
    const newline = part.indexOf("\n");
    const title = part.slice(0, newline).trim();
    const game = title.match(/^(\d+)\. /);
    return { title, body: part.slice(newline + 1).trim(), number: game ? Number(game[1]) : undefined };
  });
  return { intro, sections };
}

function ArticleCopy({ children }: { children: string }) {
  return <div className={styles.body}><ReactMarkdown components={{
    p: ({ children, node }) => {
      const first = node?.children[0];
      const label = first?.type === "element" && first.tagName === "strong"
        ? first.children.filter((child) => child.type === "text").map((child) => child.value).join("")
        : "";
      return <p className={label === "Quick check:" ? styles.check : label === "Example:" ? styles.example : undefined}>{children}</p>;
    },
  }}>{children}</ReactMarkdown></div>;
}

export function ClassroomGamesArticle({ markdown, edition = "games" }: { markdown: string; edition?: "games" | "warmups" }) {
  const { intro, sections } = sectionsFromMarkdown(markdown);
  const games = sections.filter((section) => section.number);
  const warmups = edition === "warmups";
  return <article className={styles.article}>
    <header className={styles.hero}>
      <span aria-hidden="true" className={styles.heroRing} />
      <p className={styles.eyebrow}><BookOpen size={17} aria-hidden="true" /> The classroom ideas collection</p>
      <h1>{warmups ? "Warm-up activities for any classroom" : "11 no-prep and low-prep English games for kids (ESL)"}</h1>
      <p className={styles.subtitle}>{warmups ? "Eight short ways to retrieve, speak, notice and think at the start of a lesson." : "Small setup. Plenty to say. Games for online and offline lessons."}</p>
      <p className={styles.byline}>{warmups ? "WeKnow English teaching ideas · Editorial review copy" : "From Brady Myers’s classroom collection · WeKnow English"}</p>
      <div className={styles.tags}><span>{warmups ? "8 warm-ups · 2–5 minutes" : "11 games"}</span><span>Online + offline</span><span>Language support included</span></div>
    </header>

    {!warmups && (
      <nav aria-label="Start with a no-prep ESL game" className={styles.contents}>
        <h2><Target size={21} aria-hidden="true" /> Pick a game for today</h2>
        <ol>
          <li><a href="#game-5">Five minutes: Word Chains</a></li>
          <li><a href="#game-2">Beginner speaking: 10 Questions</a></li>
          <li><a href="#game-6">Vocabulary review: Name 5</a></li>
        </ol>
        <p>Choose familiar words and adjust the time to your class. The quick-start games above need no prepared materials; the Taboo activity below needs a word and three forbidden words.</p>
        <p>Teaching an animal unit? Use 10 Questions after the <Link href="/resources/animals">Animals ESL lesson</Link>. These three games use familiar words and need no materials prepared in advance.</p>
        <p>Teaching online? Try these activities in the <Link href="/english-teaching-platform">WeKnow English classroom</Link> or <Link href="/teacher/signup">start with free Teacher Beta</Link>.</p>
      </nav>
    )}

    <figure className={styles.figure}>
      <Image src={mediaUrl("/articles/no-prep-games/classroom-categories-v1.webp")} width={1536} height={1024} sizes="(max-width: 768px) calc(100vw - 32px), 704px" preload alt="Illustration of a teacher and three children sharing guesses during a classroom category game." />
      <figcaption><MessageCircle size={16} aria-hidden="true" /> One category. A few familiar words. Everyone has a turn.<span>Classroom illustration</span></figcaption>
    </figure>

    <ArticleCopy>{intro}</ArticleCopy>

    <nav aria-label={warmups ? "Jump to a warm-up activity" : "Jump to a classroom game"} className={styles.contents}>
      <h2><Target size={21} aria-hidden="true" /> {warmups ? "Choose a warm-up" : "Find your next game"}</h2>
      <p>Jump straight to the instructions.</p>
      <ol>{games.map((game) => <li key={game.number}><a href={`#game-${game.number}`}><span aria-hidden="true">{String(game.number).padStart(2, "0")}</span>{game.title.replace(/^\d+\. /, "")}</a></li>)}</ol>
    </nav>

    {sections.map((section) => <div key={section.title}>
      {section.number === (warmups ? 5 : 6) && <figure className={styles.figure}>
        <Image src={mediaUrl("/articles/no-prep-games/classroom-questions-v1.webp")} width={1536} height={1024} sizes="(max-width: 768px) calc(100vw - 32px), 704px" alt="Illustration of children listening, thinking, and asking questions together at a classroom table." />
        <figcaption><Lightbulb size={17} aria-hidden="true" /> Give thinking time before the next answer.<span>Classroom illustration</span></figcaption>
      </figure>}
      {section.number ? <section id={`game-${section.number}`} className={`${styles.game} ${section.number % 3 === 0 ? styles.peach : section.number % 3 === 1 ? styles.purple : styles.teal}`} aria-labelledby={`game-title-${section.number}`}>
        <header className={styles.gameHeader}>
          <span aria-hidden="true" className={styles.number}>{String(section.number).padStart(2, "0")}</span>
          <div><p className={styles.gameLabel}>{warmups ? "Warm-up activity" : `Classroom game${section.number === 3 ? " · light prep" : ""}`}</p><h2 id={`game-title-${section.number}`} className={styles.gameTitle} aria-label={section.title}>{section.title.replace(/^\d+\. /, "")}</h2></div>
        </header>
        <ArticleCopy>{section.body}</ArticleCopy>
      </section> : <section className={styles.guide}>
        <h2><Lightbulb size={22} aria-hidden="true" />{section.title}</h2>
        <ArticleCopy>{section.body}</ArticleCopy>
      </section>}
    </div>)}
  </article>;
}
