import type { ReactNode } from "react";

/** Each workspace renders the progress steps appropriate to its teacher flow. */
export default function VocabularyListsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {children}
    </div>
  );
}
