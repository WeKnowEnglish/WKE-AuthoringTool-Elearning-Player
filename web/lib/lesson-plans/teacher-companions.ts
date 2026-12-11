/** Public teaching companions. Filenames are an allowlist, never request paths. */
export const TEACHER_COMPANIONS = [
  {
    slug: "school-things",
    title: "School Things",
    description: "Name familiar school objects, then practise asking for and lending them.",
    task: "Classroom dialogue",
    previewImage: "/resources/school-things-preview.png",
    previewAlt: "School Things worksheet with eight object pictures and a word bank.",
    wordFile: "WeKnow-English-School-Things-Companion.docx",
    pdfFile: "WeKnow-English-School-Things-Printable.pdf",
    activityId: "3a587891-8631-462f-8c0e-0af04d3b9a14",
    words: "school bag, rubber, pencil, ruler, notebook, book, pencil case, pen",
    note: "The printable dialogue is teacher-assessed. The online picture check practises object names; it does not assess the spoken dialogue.",
  },
  {
    slug: "animals",
    title: "Animals",
    description: "Name eight animals and give clues for a partner to guess one.",
    task: "Describe and guess",
    previewImage: "/resources/animals-preview.png",
    previewAlt: "Animals matching worksheet with eight animal pictures and a word bank.",
    wordFile: "WeKnow-English-Animals-Companion.docx",
    pdfFile: "WeKnow-English-Animals-Printable.pdf",
    activityId: "c69c370e-7f8f-4270-a29b-febca6f19d01",
    words: "cat, dog, duck, hamster, snake, lizard, lion, giraffe",
    note: "The printable description task is teacher-assessed. Start online with picture practice; pilot audio and some sentence-picture examples still need review.",
  },
] as const;

export type TeacherCompanion = (typeof TEACHER_COMPANIONS)[number];
export type CompanionFormat = "word" | "pdf" | "zip";

export function findTeacherCompanion(slug: string) {
  return TEACHER_COMPANIONS.find((pack) => pack.slug === slug);
}

export function parseCompanionResourceId(resourceId: string): { pack: TeacherCompanion; format: CompanionFormat } | null {
  const match = /^companion:([a-z-]+):(word|pdf|zip)$/.exec(resourceId);
  if (!match) return null;
  const pack = findTeacherCompanion(match[1]);
  return pack ? { pack, format: match[2] as CompanionFormat } : null;
}
