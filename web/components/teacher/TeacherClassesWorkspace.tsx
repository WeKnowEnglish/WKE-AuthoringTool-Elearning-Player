"use client";

import Link from "next/link";
import { TeacherPageHeader } from "./workspace/TeacherWorkspaceUI";
import styles from "./workspace/TeacherWorkspace.module.css";
import { useState } from "react";
import { Plus, ChevronRight, Users } from "lucide-react";
import { isOrdinaryNavigationClick, noteClassListEntry } from "@/lib/teacher/class-hub-history";
import type { TeacherClassSummary } from "@/lib/data/teacher-classes";

/** Class roster entry point; no bank, Classroom Wall or toolkit dependencies. */
export function TeacherClassesWorkspace({
  classes,
  notice,
}: {
  classes: TeacherClassSummary[];
  notice?: string | null;
}) {
  const [showArchived, setShowArchived] = useState(false);
  const archived = classes.filter((item) => item.archived_at);
  const visible = classes.filter((item) => showArchived || !item.archived_at);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <TeacherPageHeader title="Classes" description="Manage students, assign work and review results."
        actions={<Link href="/teacher/classes/new" className={styles.primaryAction}><Plus size={18} aria-hidden="true" />New class</Link>} />
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          {notice}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3 text-xs text-stone-500">
        <span>
          {visible.length} {visible.length === 1 ? "class" : "classes"}
        </span>
        {archived.length ? (
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className="min-h-9 font-semibold text-stone-600 underline"
          >
            {showArchived
              ? "Hide archived"
              : `Show archived (${archived.length})`}
          </button>
        ) : null}
      </div>
      {visible.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((item) => (
            <li key={item.id}>
              <Link
                href={`/teacher/classes/${item.id}`}
                onClick={event => { if (isOrdinaryNavigationClick(event)) noteClassListEntry(item.id); }}
                className="flex min-h-24 items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 hover:border-teal-400"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                  <Users className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-base font-semibold text-stone-900">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-xs text-stone-500">
                    {item.enrollmentCount} students ·{" "}
                    {item.class_kind === "trial" ? "Trial" : "Regular"}
                    {item.archived_at ? " · Archived" : ""}
                  </span>
                  <span className="mt-2 inline-block rounded-md bg-stone-100 px-2 py-1 font-mono text-xs tracking-wider text-stone-700">
                    {item.join_code}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-600">
          {classes.length
            ? "No active classes. Show archived classes to view their history."
            : "Create your first class, then share its join code with students."}
        </div>
      )}
    </div>
  );
}
