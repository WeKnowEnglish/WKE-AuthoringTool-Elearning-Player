"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./ActivityCompletionSummary.module.css";

type Props = {
  title?: string;
  activityTitle: string;
  detail?: string;
  art?: ReactNode;
  /** Only voluntary activities; not a server persistence or submission receipt. */
  doneHref: string;
  doneLabel?: string;
  onPracticeAgain?: () => void;
};

/** Compact voluntary activity finish. Never claims a successful server save. */
export function ActivityCompletionSummary({
  title = "Nice work!",
  activityTitle,
  detail,
  art,
  doneHref,
  doneLabel = "Done",
  onPracticeAgain,
}: Props) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className={styles.card} aria-labelledby={headingId} data-activity-completion>
      <div className={styles.art} aria-hidden="true">
        {art}
        <span className={styles.check}><CheckCircle2 size={36} strokeWidth={2.2}/></span>
      </div>
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>{title}</h2>
      <p className={styles.title}>{activityTitle}</p>
      {detail ? <p className={styles.detail}>{detail}</p> : null}
      <p className={styles.status}><CheckCircle2 size={16} aria-hidden/>Activity complete</p>
      <div className={styles.actions}>
        <Link href={doneHref} className={styles.done}>{doneLabel}</Link>
        {onPracticeAgain ? (
          <button type="button" className={styles.practice} onClick={onPracticeAgain}>Practice again</button>
        ) : null}
      </div>
    </section>
  );
}
