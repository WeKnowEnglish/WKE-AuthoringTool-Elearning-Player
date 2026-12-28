import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, FolderOpen, FileText, Layers3, Printer, Plus, ChevronDown } from "lucide-react";
import styles from "./TeacherResources.module.css";

export function TeacherResourcesHeader({ section, search }: { section: "library" | "materials"; search?: ReactNode }) {
  const links = [
    { id: "library", label: "WKE Library", href: "/teacher/activity-builder/library", Icon: BookOpen },
    { id: "materials", label: "My materials", href: "/teacher/activities", Icon: FolderOpen },
    { id: "documents", label: "Docs & slides", href: "/teacher/classroom-activities", Icon: FileText },
    { id: "tracks", label: "Learning tracks", href: "/teacher/activity-builder/tracks", Icon: Layers3 },
    { id: "print", label: "Print resources", href: "/resources#teacher-lesson-plans", Icon: Printer },
  ];
  return <>
    <header className={styles.header}>
      <h1>Resources</h1>
      {search ? <div className={styles.searchSlot}>{search}</div> : null}
      <Link href="/teacher/beta/create" className={styles.primary}><Plus size={18} aria-hidden /> Create activity</Link>
    </header>
    <nav aria-label="Resource sections" className={styles.tabs}>
      {links.map(({id,label,href,Icon},index) => <Link key={id} data-secondary={index>1 || undefined} href={href} prefetch={false} aria-current={section === id ? "page" : undefined}><Icon size={17} aria-hidden /><span>{label}</span></Link>)}
      <details className={styles.mobileMore}>
        <summary>More <ChevronDown size={15} aria-hidden /></summary>
        <div>{links.slice(2).map(({id,label,href,Icon})=><Link key={id} href={href} prefetch={false}><Icon size={17} aria-hidden />{label}</Link>)}</div>
      </details>
    </nav>
  </>;
}
