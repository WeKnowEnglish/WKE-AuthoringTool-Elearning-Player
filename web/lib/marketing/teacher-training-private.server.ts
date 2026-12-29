import { readFile, stat } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { TEACHER_TRAINING_MODULES } from "./teacher-training";

export type PrivateModule = { number: number; title: string; content: string; answerGuide: string; next: string };
export type ModuleSection = { id: string; title: string; markdown: string };

// This server-only filesystem boundary intentionally excludes all course text from the PUBLIC repository.
export function parsePrivateTrainingBundle(raw: string): PrivateModule[] | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || !("schemaVersion" in data) || data.schemaVersion !== 1 || !("modules" in data) || !Array.isArray(data.modules) || data.modules.length !== 9) return null;
    const modules: PrivateModule[] = [];
    for (const expected of TEACHER_TRAINING_MODULES.slice(1)) {
      const item: unknown = data.modules.find(entry => entry && typeof entry === "object" && entry.number === expected.number);
      if (!item || typeof item !== "object" || !("title" in item) || item.title !== expected.title ||
          !("content" in item) || typeof item.content !== "string" || !item.content.trim() ||
          !("answerGuide" in item) || typeof item.answerGuide !== "string" || !item.answerGuide.trim() ||
          !("next" in item) || typeof item.next !== "string" || !item.next.trim()) return null;
      modules.push({ number: expected.number, title: expected.title, content: item.content, answerGuide: item.answerGuide, next: item.next });
    }
    return modules;
  } catch { return null; }
}

export async function loadPrivateTrainingModule(number: number): Promise<PrivateModule | null> {
  if (!Number.isInteger(number) || number < 2 || number > 10) return null;
  const file = process.env.WKE_TEACHER_TRAINING_CONTENT_FILE;
  if (!file || !isAbsolute(file)) return null;
  try {
    const info = await stat(file);
    if (!info.isFile() || info.size > 1024 * 1024) return null;
    const modules = parsePrivateTrainingBundle(await readFile(file, "utf8"));
    return modules?.find(module => module.number === number) ?? null;
  } catch { return null; }
}

export function splitModuleSections(markdown: string): ModuleSection[] {
  const matches = [...markdown.matchAll(/^## (.+)$/gm)];
  const sections: ModuleSection[] = [{ id: "introduction", title: "Introduction", markdown: markdown.slice(0, matches[0]?.index ?? markdown.length).trim() }];
  matches.forEach((match, index) => {
    const start = (match.index ?? 0) + match[0].length;
    sections.push({ id: `section-${index+1}`, title: match[1], markdown: markdown.slice(start, matches[index+1]?.index ?? markdown.length).trim() });
  });
  return sections.filter(section => section.markdown);
}
