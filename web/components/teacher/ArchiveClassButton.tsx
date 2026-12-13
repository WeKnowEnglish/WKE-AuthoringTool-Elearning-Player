"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/teacher/ConfirmDialog";
import { archiveTeacherClass } from "@/lib/actions/teacher-classes";
import { restoreTeacherClass } from "@/lib/actions/teacher-class-management";

type Props = {
  classId: string;
  archived: boolean;
};

export function ArchiveClassButton({ classId, archived }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const run = () => {
    setError(null);
    startTransition(async () => {
      const result = archived
        ? await restoreTeacherClass(classId)
        : await archiveTeacherClass(classId);
      if (!result.ok) {
        setError(result.error);
        setConfirmOpen(false);
        return;
      }
      window.location.reload();
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {archived ? (
        <p className="text-sm font-semibold text-amber-800">
          Archived — students cannot join with the code.
        </p>
      ) : null}
      <button
        type="button"
        disabled={isPending}
        onClick={() => setConfirmOpen(true)}
        className={
          archived
            ? "rounded border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-50"
            : "rounded border border-amber-700 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50"
        }
      >
        {archived
          ? isPending ? "Restoring…" : "Restore class"
          : isPending ? "Archiving…" : "Archive class"}
      </button>
      {error ? <p role="alert" className="w-full text-sm text-red-700">{error}</p> : null}
      <ConfirmDialog
        open={confirmOpen}
        title={archived ? "Restore this class?" : "Archive this class?"}
        message={
          archived
            ? "The class moves back to your active classes and students can join with the class code again."
            : "Students will not be able to join with the code. You can restore the class later."
        }
        confirmLabel={archived ? "Restore class" : "Archive class"}
        tone={archived ? "default" : "danger"}
        busy={isPending}
        onConfirm={run}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
