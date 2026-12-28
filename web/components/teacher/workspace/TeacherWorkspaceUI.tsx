import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import styles from "./TeacherWorkspace.module.css";

/** Layout primitives accept content/actions; they never fetch, save, or decide permissions. */
export function TeacherPageHeader({ title, description, eyebrow, actions }: {
  title: ReactNode; description?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode;
}) {
  return <header className={styles.pageHeader}>
    <div>{eyebrow ? <div className={styles.eyebrow}>{eyebrow}</div> : null}
      <h1>{title}</h1>{description ? <div className={styles.description}>{description}</div> : null}</div>
    {actions ? <div className={styles.actions}>{actions}</div> : null}
  </header>;
}

export function TeacherPanel({ className = "", ...props }: ComponentProps<"section">) {
  return <section {...props} className={`${styles.panel} ${className}`} />;
}

export function TeacherOptionsMenu({ label, children }: { label: string; children: ReactNode }) {
  return <details className={styles.optionsMenu}>
    <summary>{label}</summary><div className={styles.optionsPanel}>{children}</div>
  </details>;
}

export function TeacherViewSwitch({ label, items }: { label: string; items: {
  id: string; label: string; selected: boolean; onSelect: () => void;
}[] }) {
  return <div className={styles.sectionLinks} role="group" aria-label={label}>
    {items.map(item => <button key={item.id} type="button" aria-pressed={item.selected}
      onClick={item.onSelect}>{item.label}</button>)}
  </div>;
}

export function TeacherSectionLinks({ label, items }: { label: string; items: {
  id: string; label: string; href: string; selected: boolean;
}[] }) {
  return <nav className={styles.sectionLinks} aria-label={label}>
    {items.map(item => <Link key={item.id} href={item.href} scroll={false}
      aria-current={item.selected ? "page" : undefined}>{item.label}</Link>)}
  </nav>;
}

export function TeacherWorkspaceFrame({ navigation, settings, preview, focused = false, children }: {
  navigation: ReactNode; settings: ReactNode; preview?: ReactNode; focused?: boolean; children: ReactNode;
}) {
  return <div className={styles.frame} data-focused-workspace={focused || undefined}>
    <a href="#teacher-workspace-content" className={styles.skip}>Skip to workspace</a>
    <header className={styles.appHeader}>
      <Link className={styles.brand} href="/teacher/classes">WeKnow English</Link>
      <div className={styles.account}>{settings}</div>
    </header>
    {preview}
    <div className={styles.body} data-teacher-workspace-scroll>
      <aside className={styles.sidebar} aria-label="Teacher workspace">{navigation}</aside>
      <div className={styles.mobileNavigation}>
        <details data-mobile-teacher-menu><summary>Navigation</summary>{navigation}</details>
      </div>
      <main id="teacher-workspace-content" tabIndex={-1} data-teacher-content
        className={styles.content}><div className={styles.surface}>{children}</div></main>
    </div>
  </div>;
}
