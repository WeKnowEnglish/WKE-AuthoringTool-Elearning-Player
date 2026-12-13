"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { renameTeacherClass } from "@/lib/actions/teacher-class-management";
import {
  CLASS_TITLE_MAX_LENGTH,
  normalizeClassTitle,
} from "@/lib/teacher-classes/class-title";

type Props = {
  classId: string;
  title: string;
  disabled?: boolean;
  onRenamed?: (title: string) => void;
};

export function RenameClassButton({ classId, title, disabled = false, onRenamed }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(title);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const inputId = useId();

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    inputRef.current?.select();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isPending]);

  const start = () => {
    setValue(title);
    setError(null);
    setOpen(true);
  };

  const save = () => {
    const normalized = normalizeClassTitle(value);
    if (!normalized.ok) {
      setError(normalized.error);
      return;
    }
    if (normalized.title === title) {
      setOpen(false);
      return;
    }
    startTransition(async () => {
      const result = await renameTeacherClass(classId, normalized.title);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onRenamed?.(result.title ?? normalized.title);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={disabled}
        title={disabled ? "Restore the class before renaming it." : "Rename class"}
        className="rounded border border-neutral-300 bg-white px-2 py-0.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
      >
        Rename
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isPending) setOpen(false);
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <h2 id={titleId} className="text-lg font-bold text-neutral-900">
              Rename class
            </h2>
            <label htmlFor={inputId} className="mt-3 block text-sm font-semibold text-neutral-800">
              Class name
            </label>
            <input
              id={inputId}
              ref={inputRef}
              value={value}
              maxLength={CLASS_TITLE_MAX_LENGTH}
              disabled={isPending}
              onChange={(event) => setValue(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
            {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setOpen(false)}
                className="min-h-10 rounded-lg border border-neutral-300 px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="min-h-10 rounded-lg bg-neutral-900 px-4 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {isPending ? "Saving…" : "Save name"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
