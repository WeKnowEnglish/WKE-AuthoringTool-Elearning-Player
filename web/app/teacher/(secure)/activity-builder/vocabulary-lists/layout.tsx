import type { ReactNode } from "react";

/** The viewport-locked teacher shell needs a scroll owner for every editor stage. */
export default function VocabularyListsLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-vocabulary-workspace-scroll
      className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain"
    >
      {children}
    </div>
  );
}
