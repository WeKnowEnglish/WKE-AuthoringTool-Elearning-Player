import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ enrich: vi.fn() }));
vi.mock("@/lib/actions/lexicon-media", () => ({ enrichVocabListMediaFromLexicon: mocks.enrich }));
import { createBakeryVocabularyListDocument } from "@/lib/activity-builder/vocabulary-list/document";
import { vocabularyFingerprint } from "@/lib/activity-builder/vocabulary-list/fingerprint";
import { compileAndPublishQuizzesFromVocabList, refreshActivitiesFromVocabList, listActivitiesGeneratedFromVocabList } from "@/lib/activity-library/compile-quizzes-from-vocab-studio";

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe("saved practice revision integration", () => {
  it("publishes the enriched content revision and reloads the same recipe", async () => {
    const document = createBakeryVocabularyListDocument();
    const before = await vocabularyFingerprint(document);
    mocks.enrich.mockImplementation(async list => ({ ...list, entries: list.entries.map((entry: object, index: number) => index === 0 ? { ...entry, imageUrl: "https://synthetic.invalid/bread.png" } : entry) }));
    let saved: Record<string, any> | undefined;
    vi.stubGlobal("fetch", vi.fn(async (_url, options) => {
      if (options.method === "POST") {
        saved = JSON.parse(options.body);
        return Response.json({ ok: true, id: "practice-1" });
      }
      return Response.json({ ok: true, activities: [{ ...saved, id: "practice-1", updated_at: "2026-12-12" }] });
    }));
    const built = await compileAndPublishQuizzesFromVocabList({ list: document, formats: ["multiple_choice"], vocabListId: "source-1", creationKeyPrefix: "beta-practice:source-1", sourceFingerprint: before, mcPromptMode: "definition" });
    const after = await vocabularyFingerprint(built.list);
    expect(after).not.toBe(before);
    expect(saved?.creation_key).toBe("beta-practice:source-1:multiple_choice");
    expect(saved?.source.generation.sourceFingerprint).toBe(after);
    expect(saved?.pack.screens[0].question).toContain(document.entries[0].definitionEn);
    const reloaded = await listActivitiesGeneratedFromVocabList("source-1");
    expect(reloaded[0].recipe?.sourceFingerprint).toBe(after);
    expect(reloaded[0].recipe?.settings?.mcPromptMode).toBe("definition");
  });
  it("refreshes the existing identity while retaining source metadata and recomputing the revision", async () => {
    const document = createBakeryVocabularyListDocument();
    mocks.enrich.mockImplementation(async list => ({ ...list, entries: list.entries.map((entry: object, index: number) => index === 0 ? { ...entry, definitionEn: "Changed synthetic meaning" } : entry) }));
    const requests: any[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url, options) => { requests.push(JSON.parse(options.body)); return Response.json({ ok: true, id: "existing-1" }); }));
    const result = await refreshActivitiesFromVocabList({ list: document, vocabListId: "source-1", guardRevisions: true, activities: [{ id: "existing-1", title: "Teacher title", format: "multiple_choice", label: "Questions", itemCount: 4, playPath: "", bankPath: "", updatedAt: "", source: { customTag: "retain", studioRevision: "12345678-1234-4234-8234-123456789abc" }, recipe: { kind: "vocabulary_list", version: 1, vocabListId: "source-1", format: "multiple_choice", sourceFingerprint: await vocabularyFingerprint(document), settings: { mcPromptMode: "definition" } } }] });
    expect(requests).toHaveLength(1);
    expect(requests[0].id).toBe("existing-1");
    expect(requests[0].expected_revision).toBe("12345678-1234-4234-8234-123456789abc");
    expect(requests[0].title).toBe("Teacher title");
    expect(requests[0].source.customTag).toBe("retain");
    expect(requests[0].source.generation.sourceFingerprint).toBe(await vocabularyFingerprint(result.list));
    expect(requests[0].pack.screens[0].question).toContain("Changed synthetic meaning");
  });
});
