import styles from "./workspace/TeacherWorkspace.module.css";

/** A private data-free loading shell: no roster, assignment, or identity is prefetched. */
export function TeacherWorkspaceLoading({ title, cards = false }: { title: string; cards?: boolean }) {
  return (
    <section aria-busy="true" aria-label={`Loading ${title.toLowerCase()}`} data-teacher-route-loading className={styles.routeLoading}>
      <h1>{title}</h1>
      <p role="status">Loading your workspace.</p>
      <div aria-hidden="true" className={styles.routeLoadingToolbar} />
      <div aria-hidden="true" className={cards ? styles.routeLoadingCards : styles.routeLoadingRows}>
        {[1, 2, 3].map(item => <div key={item} />)}
      </div>
    </section>
  );
}
