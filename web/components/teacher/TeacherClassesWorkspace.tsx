"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, ChevronRight, Users } from "lucide-react";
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
    <main className="mx-auto w-full max-w-6xl space-y-4 py-5 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Classes
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage students, assign work and review results.
          </p>
        </div>
        <Link
          href="/teacher/classes/new"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          New class
        </Link>
      </header>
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
                className="flex min-h-24 items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 hover:border-violet-300"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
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
    </main>
  );
}
