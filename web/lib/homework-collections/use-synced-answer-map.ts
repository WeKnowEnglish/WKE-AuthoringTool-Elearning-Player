import { useCallback, useState } from "react";

type AnswerUpdater<T extends string> =
  | Record<string, T>
  | ((prev: Record<string, T>) => Record<string, T>);

/** Controlled or local answer map for homework collection embeds. */
export function useSyncedAnswerMap<T extends string = string>(
  external?: Record<string, T>,
  onExternalChange?: (next: Record<string, T>) => void,
): [Record<string, T>, (next: AnswerUpdater<T>) => void] {
  const [local, setLocal] = useState<Record<string, T>>(external ?? {});
  const answers = external ?? local;
  const setAnswers = useCallback(
    (next: AnswerUpdater<T>) => {
      const resolved =
        typeof next === "function" ? next(external ?? local) : next;
      onExternalChange?.(resolved);
      if (external === undefined) setLocal(resolved);
    },
    [external, local, onExternalChange],
  );
  return [answers, setAnswers];
}
