import Link from "next/link";
import styles from "./ClassHub.module.css";

export type ClassVocabularyListSummary = {
  id: string;
  title: string;
  entryCount: number | null;
  href: string;
};

type Props = {
  archived: boolean;
  lists: ClassVocabularyListSummary[];
};

export function ClassVocabularyListsPanel({ archived, lists }: Props) {
  return (
    <section className={styles.vocabPanel}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-neutral-900">Vocabulary lists</h2>

        </div>
        {!archived ? (
          <Link
            href="/teacher/activity-builder/vocabulary-lists"
            className={styles.launchSecondary}
          >
            Manage lists
          </Link>
        ) : null}
      </div>

      {lists.length === 0 ? (
        <p className={styles.muted}>
          No vocabulary lists yet.{" "}
          <Link
            href="/teacher/activity-builder/vocabulary-lists"
            className="font-medium text-blue-700 underline"
          >
            Create one in Activity Builder
          </Link>
        </p>
      ) : (
        <ul className={styles.lessonList}>
          {lists.map((list) => (
            <li key={list.id}>
              <Link
                href={list.href}
                className={styles.lessonRow}
              >
                <span className="font-medium text-neutral-900">{list.title}</span>
                <span className="text-xs text-neutral-500">
                  {list.entryCount == null
                    ? "Open →"
                    : `${list.entryCount} word${list.entryCount === 1 ? "" : "s"}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
