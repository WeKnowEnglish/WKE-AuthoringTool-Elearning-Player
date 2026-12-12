"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Optional quiz-sequence context so McQuizView can show "Question 2 of 10" and label the
 * final advance button "Finish". Provided by quiz pilots/previews that know the full list of
 * mc_quiz screens; McQuizView falls back to "Next question" without it.
 */
const McQuizProgressContext = createContext<readonly string[] | null>(null);

export function McQuizProgressProvider({
  signatures,
  children,
}: {
  /** Ordered {@link mcQuizScreenSignature} values for every mc_quiz screen in the quiz. */
  signatures: readonly string[];
  children: ReactNode;
}) {
  return (
    <McQuizProgressContext.Provider value={signatures}>{children}</McQuizProgressContext.Provider>
  );
}

export function useMcQuizProgressSignatures(): readonly string[] | null {
  return useContext(McQuizProgressContext);
}
