"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { ArrowRight, BookOpen, Check, FileText, ImageIcon, Layers3, ListChecks, Presentation } from "lucide-react";
import { adminTeacherPreviewStore } from "@/lib/admin-teacher-preview";
import styles from "./CreateWorkflow.module.css";

function CreateLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className={styles.primary} aria-label={label}>Create <ArrowRight size={16} aria-hidden="true" /></Link>;
}

function Example({ kind }: { kind: "words" | "quiz" | "picture" | "materials" | "track" }) {
  // Illustrated examples are deliberately decorative and non-interactive.
  // They demonstrate actual basic formats without claiming extra functionality.
  if (kind === "words") return <div className={styles.example} aria-hidden="true">
    <div className={styles.exampleWordList}><span>apple</span><span>orange</span><span>carrot</span></div>
    <div className={styles.exampleFlash}><span className={styles.appleImage} /><strong>apple</strong><span>A fruit that can be red or green</span></div>
  </div>;
  if (kind === "quiz") return <div className={`${styles.example} ${styles.exampleQuiz}`} aria-hidden="true">
    <strong>Which fruit can be red or green?</strong>
    <span className={styles.exampleAnswer}><Check size={14} /> apple</span>
    <span>○ banana</span><span>○ bread</span>
  </div>;
  if (kind === "picture") return <div className={`${styles.example} ${styles.examplePicture}`} aria-hidden="true">
    <span className={styles.pictureMarker}>●</span><span className={styles.pictureLabel}>Library</span>
  </div>;
  if (kind === "materials") return <div className={`${styles.example} ${styles.exampleMaterials}`} aria-hidden="true">
    <div className={styles.paper}><strong>My day</strong><i /><i /><i /><span>What did you do today?</span></div>
    <div className={styles.slide}><strong>My day</strong><div><BookOpen size={25} /><ImageIcon size={25} /></div><span>● ○ ○</span></div>
  </div>;
  return <div className={`${styles.example} ${styles.exampleTrack}`} aria-hidden="true">
    <span><BookOpen size={23} /> Vocabulary</span><ArrowRight size={16} /><span><ListChecks size={23} /> Quick quiz</span><ArrowRight size={16} /><span><Layers3 size={23} /> Review</span>
  </div>;
}

function Card({ title, description, example, children }: { title: string; description: string; example: "words" | "quiz" | "picture" | "materials" | "track"; children: ReactNode }) {
  return <article className={styles.createCard}>
    <div><h2>{title}</h2><p>{description}</p></div>
    <Example kind={example} />
    <div className={styles.cardActions}>{children}</div>
  </article>;
}

/** Shared, outcome-first chooser. Server routes and actions still own access. */
export function CreateActivityChooser({ showExplore, showAdvancedCatalog, isAdmin = false }: {
  showExplore: boolean; showAdvancedCatalog: boolean; isAdmin?: boolean;
}) {
  const previewAsBeta = useSyncExternalStore(adminTeacherPreviewStore.subscribe, adminTeacherPreviewStore.getSnapshot, adminTeacherPreviewStore.getServerSnapshot);
  const limitedPreview = isAdmin && previewAsBeta;
  return <main data-create-workflow className={styles.chooser}>
    <header className={styles.pageHeader}>
      <p className={styles.kicker}>Create activity</p>
      <h1>What would you like students to do?</h1>
      <p>Choose an activity to start.</p>
    </header>
    <div className={styles.practiceGrid} data-create-options>
      <Card title="Vocabulary practice" description="Learn useful words and build study cards, meaning questions or spelling practice." example="words">
        <CreateLink href="/teacher/activity-builder/vocabulary-lists?guided=1" label="Create vocabulary practice" />
      </Card>
      <Card title="Quick quiz" description="Check understanding with up to ten questions." example="quiz">
        <CreateLink href="/teacher/beta/create/quiz" label="Create quick quiz" />
      </Card>
      {showExplore && !limitedPreview ? <Card title="Explore a picture" description="Make an interactive picture with words, clues and audio." example="picture">
        <CreateLink href="/teacher/activity-builder/hotspots" label="Create an interactive picture" />
      </Card> : null}
    </div>
    <div className={styles.materialGrid}>
      <Card title="Classroom materials" description="Prepare a document or slide deck to use in class." example="materials">
        <Link href="/teacher/classroom-activities?new=document" className={styles.secondary}><FileText size={18} aria-hidden="true" />Shared document</Link>
        <Link href="/teacher/classroom-activities?new=presentation" className={styles.secondary}><Presentation size={18} aria-hidden="true" />Presentation</Link>
      </Card>
      <Card title="Build a lesson track" description="Combine activities into a practice sequence, homework or an assessment." example="track">
        <CreateLink href="/teacher/activity-builder/tracks/new" label="Create a lesson track" />
        <Link href="/teacher/activity-builder/tracks" className={styles.textLink}>Open saved tracks</Link>
      </Card>
    </div>
    <div className={styles.moreTools}>
      <div><h2>More ways to practise</h2><p>Choose from the full quiz builder and your existing tools.</p></div>
      <Link href="/teacher/activity-builder/quizzes" className={styles.textLink}>More quiz formats <ArrowRight size={16} aria-hidden="true" /></Link>
      {showAdvancedCatalog && !limitedPreview ? <Link href="/teacher/activity-builder" className={styles.textLink}>Advanced activity catalog <ArrowRight size={16} aria-hidden="true" /></Link> : null}
    </div>
    <footer className={styles.chooserFooter}>Already have something? Open <Link href="/teacher/activities" className={styles.textLink}>My activities</Link> or <Link href="/teacher/activity-builder/library" className={styles.textLink}>WKE Library</Link>.</footer>
  </main>;
}
