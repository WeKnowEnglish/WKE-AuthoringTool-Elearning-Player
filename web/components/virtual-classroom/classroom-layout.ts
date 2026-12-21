import styles from "./ClassroomStudyLayout.module.css";

/** Presentation shared by the full classroom and the three-student beta room. */
export const classroomWorkspaceClass =
  `flex h-dvh min-h-0 flex-row overflow-hidden bg-gradient-to-b from-slate-50 to-teal-50 ${styles.workspace}`;

export function classroomVideoShellClass(
  layout: "dock" | "stage",
  mobileDocumentMode = false,
  mobileVideoOpen = false,
  customMedia = false,
) {
  if (layout === "stage") return "pointer-events-auto fixed inset-0 z-40 flex flex-col overflow-hidden";
  if (customMedia) {
    return `pointer-events-auto relative z-20 flex min-h-0 min-w-0 shrink-0 flex-col ${styles.video}`;
  }
  return "pointer-events-auto relative z-20 flex h-dvh w-[min(42vw,400px)] min-w-[240px] max-w-[420px] shrink-0 flex-col overflow-hidden border-r" +
    (mobileDocumentMode
      ? mobileVideoOpen
        ? " max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:z-40 max-sm:h-[65dvh] max-sm:w-auto max-sm:min-w-0 max-sm:max-w-none max-sm:rounded-xl max-sm:border max-sm:shadow-xl"
        : " max-sm:hidden"
      : "");
}
