/** Product navigation only. Server actions and database policies retain permission checks. */
export const TEACHER_BETA_LINKS = [
  {
    label: "Live teaching",
    href: "/teacher/beta/live",
    description: "Teach a live lesson with up to three students.",
  },
  {
    label: "Start here",
    href: "/teacher/beta",
    description: "Try your first teaching cycle with a short guide.",
  },
  {
    label: "Classes",
    href: "/teacher/classes",
    description:
      "Create a class, invite students, assign work, and review completion.",
  },
  {
    label: "WKE Library",
    href: "/teacher/activity-builder/library",
    description:
      "Browse ready-made activities and copy a starter to your private bank.",
  },
  {
    label: "Create",
    href: "/teacher/beta/create",
    description: "Make a vocabulary activity, quiz, or short lesson track.",
  },
  {
    label: "My activities",
    href: "/teacher/activities",
    description: "Find, preview, and assign the activities you have saved.",
  },
] as const;

export const TEACHER_BETA_CREATE_LINKS = [
  {
    label: "Vocabulary activity",
    href: "/teacher/activity-builder/vocabulary-lists",
    description: "Choose a small set of useful words, then build practice.",
  },
  {
    label: "Quick quiz",
    href: "/teacher/beta/create/quiz",
    description: "Check one learning objective with a short quiz and feedback.",
  },
  {
    label: "Lesson track",
    href: "/teacher/activity-builder/tracks",
    description: "Sequence existing activities into a guided lesson.",
  },
] as const;
