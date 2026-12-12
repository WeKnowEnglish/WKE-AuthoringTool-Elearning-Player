import type { VocabularyListDocument } from "@/lib/activity-builder/vocabulary-list/types";
import type { VocabCompileFormat, LinkedVocabActivity } from "@/lib/activity-library";

export const BETA_PRACTICE_FORMATS = ["flashcards", "multiple_choice", "letter_mixup"] as const;
export type BetaDraft = { version: 1; document: VocabularyListDocument; sourceId: string | null; savedKey: string | null; formats: VocabCompileFormat[]; updatedAt: string };
export function vocabularyContentKey(doc: VocabularyListDocument): string { return JSON.stringify(doc); }
export function betaVocabularyIssues(doc: VocabularyListDocument, formats: readonly string[]): string[] {
  const issues: string[] = [];
  if (!doc.name.trim()) issues.push("Give your activity a name.");
  const words = doc.entries.filter(e => e.word.trim());
  if (words.length === 0) issues.push("Add at least one word.");
  if (doc.entries.some(e => !e.word.trim())) issues.push("Complete or remove the empty word rows.");
  if (new Set(words.map(e => e.word.trim().toLowerCase())).size !== words.length) issues.push("Use each word only once.");
  if (!formats.length) issues.push("Choose at least one way to practise.");
  if (formats.some(f => !BETA_PRACTICE_FORMATS.includes(f as never))) issues.push("Open the advanced editor for that practice type.");
  if (formats.includes("multiple_choice") && words.length < 2) issues.push("Meaning questions need at least two different words.");
  if ((formats.includes("multiple_choice") || formats.includes("flashcards")) && words.some(e => !e.definitionEn?.trim())) issues.push("Add a short meaning for each word so learners have a clear clue.");
  if (formats.includes("multiple_choice") && new Set(words.map(e => e.definitionEn?.trim().toLowerCase())).size !== words.length) issues.push("Give the words distinct meanings so each question has one clear answer.");
  if (formats.includes("letter_mixup") && words.some(e => e.word.trim().replace(/\s/g, "").length < 2)) issues.push("Spelling practice needs words with at least two letters.");
  return issues;
}
export const betaDraftPrefix = (owner: string) => `wke:beta-vocabulary:v1:${encodeURIComponent(owner)}:`;
export function parseBetaDraft(text: string | null): BetaDraft | null {
  if (!text || text.length > 2_000_000) return null;
  try {
    const value = JSON.parse(text), doc = value.document;
    if (value.version !== 1 || !doc || doc.version !== 1 || doc.kind !== "vocabulary-list" || typeof doc.id !== "string" || !doc.id || typeof doc.name !== "string" || !Array.isArray(doc.entries) || doc.entries.length > 100) return null;
    if (doc.cefr !== undefined && typeof doc.cefr !== "string") return null;
    if (doc.entries.some((e: Record<string, unknown>) => !e || typeof e.id !== "string" || !e.id || typeof e.word !== "string" || Object.entries(e).some(([key, v]) => key !== "imageFit" && typeof v !== "string"))) return null;
    if (new Set(doc.entries.map((e: { id: string }) => e.id)).size !== doc.entries.length) return null;
    if (value.sourceId !== null && (typeof value.sourceId !== "string" || value.sourceId.length > 128)) return null;
    if (value.savedKey !== null && typeof value.savedKey !== "string") return null;
    if (!Array.isArray(value.formats) || value.formats.some((f: string) => !BETA_PRACTICE_FORMATS.includes(f as never)) || typeof value.updatedAt !== "string") return null;
    return value as BetaDraft;
  } catch { return null; }
}
export function readBetaDraft(owner: string, key: string, storage: Storage): BetaDraft | null { try { return parseBetaDraft(storage.getItem(betaDraftPrefix(owner) + encodeURIComponent(key))); } catch { return null; } }
export function listBetaDrafts(owner: string, storage: Storage): { key: string; draft: BetaDraft }[] {
  const found: { key: string; draft: BetaDraft }[] = [];
  try { const prefix = betaDraftPrefix(owner);for (let i = 0; i < storage.length; i++) { const key = storage.key(i);if (!key?.startsWith(prefix)) continue;const draft = parseBetaDraft(storage.getItem(key));if (draft) found.push({key:decodeURIComponent(key.slice(prefix.length)), draft}); } } catch { /* Storage is optional; UI reports write failures. */ }
  return found.sort((a,b)=>b.draft.updatedAt.localeCompare(a.draft.updatedAt));
}
export function writeBetaDraft(owner: string, key: string, draft: BetaDraft, storage: Storage): boolean {
  try { const text=JSON.stringify(draft);if (!parseBetaDraft(text)) return false;storage.setItem(betaDraftPrefix(owner)+encodeURIComponent(key),text);return true; } catch { return false; }
}

/** Update only explicitly selected linked variants; never choose one of several copies silently. */
export function betaBuildPlan(formats: readonly VocabCompileFormat[], existing: readonly LinkedVocabActivity[]) {
  const update: LinkedVocabActivity[] = [], create: VocabCompileFormat[] = [];
  for (const format of formats) {
    const matches=existing.filter(e=>e.format===format);
    if(matches.length>1) throw new Error(`There is more than one saved ${format} version. Open the advanced editor to choose which version to update.`);
    if(matches.length) update.push(matches[0]);else create.push(format);
  }
  return { update, create };
}
