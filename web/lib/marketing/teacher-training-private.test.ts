import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { TEACHER_TRAINING_MODULES } from "./teacher-training";
import { parsePrivateTrainingBundle, splitModuleSections, loadPrivateTrainingModule } from "./teacher-training-private.server";
const pack = (modules: ReturnType<typeof items>) => ({schemaVersion:1, modules, sha256:createHash("sha256").update(JSON.stringify(modules)).digest("hex")});
const items = () => TEACHER_TRAINING_MODULES.slice(1).map(module => ({number:module.number,title:module.title,content:"Synthetic intro\n## Check\nSynthetic question",answerGuide:"Synthetic answer",next:"Synthetic next"}));
const synthetic = () => pack(items());
describe("private training data contract", () => {
  it("validates all nine ordered modules and keeps answers separate", () => {
    const parsed = parsePrivateTrainingBundle(JSON.stringify(synthetic()));
    expect(parsed?.map(item => item.number)).toEqual([2,3,4,5,6,7,8,9,10]);
    expect(parsed?.[0].answerGuide).toBe("Synthetic answer");
    expect(parsed?.[0].content).not.toContain("Synthetic answer");
  });
  it("fails closed for malformed, duplicate, incomplete and mismatched bundles", () => {
    expect(parsePrivateTrainingBundle("not JSON")).toBeNull();
    const corrupted = synthetic(); corrupted.modules[0].content = "tampered";
    expect(parsePrivateTrainingBundle(JSON.stringify(corrupted))).toBeNull();
    const missing = synthetic(); missing.modules.pop();
    expect(parsePrivateTrainingBundle(JSON.stringify(pack(missing.modules)))).toBeNull();
    const duplicate = synthetic(); duplicate.modules[8] = duplicate.modules[0];
    expect(parsePrivateTrainingBundle(JSON.stringify(pack(duplicate.modules)))).toBeNull();
    const wrong = synthetic(); wrong.modules[0].title = "Wrong title";
    expect(parsePrivateTrainingBundle(JSON.stringify(pack(wrong.modules)))).toBeNull();
    const noAnswers = synthetic(); noAnswers.modules[0].answerGuide = "";
    expect(parsePrivateTrainingBundle(JSON.stringify(pack(noAnswers.modules)))).toBeNull();
  });
  it("makes the top-level sections individually browsable", () => {
    expect(splitModuleSections("Intro\n## One\nA\n### Example\nB\n## Two\nC")).toEqual([
      {id:"introduction",title:"Introduction",markdown:"Intro"},
      {id:"section-1",title:"One",markdown:"A\n### Example\nB"},
      {id:"section-2",title:"Two",markdown:"C"}
    ]);
  });
});

const { getBucket, from, download } = vi.hoisted(() => {
  const download = vi.fn();
  return { getBucket: vi.fn(), from: vi.fn(() => ({download})), download };
});
vi.mock("@/lib/supabase/service-role-client", () => ({createServiceRoleSupabase: () => ({storage: {getBucket, from}})}));
describe("private training storage", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); vi.stubEnv("WKE_TEACHER_TRAINING_CONTENT_FILE", ""); });
  it("does not expose public buckets or read wrong environments", async () => {
    vi.stubEnv("APP_ORIGIN","https://wrong.example");
    expect(await loadPrivateTrainingModule(2)).toBeNull();
    expect(getBucket).not.toHaveBeenCalled();
    vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");
    getBucket.mockResolvedValue({data:{public:true},error:null});
    expect(await loadPrivateTrainingModule(2)).toBeNull();
    expect(from).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
  it("loads only the configured private preview object; never production fallback", async () => {
    vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");
    getBucket.mockResolvedValue({data:{public:false},error:null});
    download.mockResolvedValue({data:new Blob([JSON.stringify(synthetic())]),error:null});
    expect((await loadPrivateTrainingModule(2))?.number).toBe(2);
    expect(getBucket).toHaveBeenCalledWith("teacher-training-preview");
    expect(from).toHaveBeenCalledWith("teacher-training-preview");
    expect(download).toHaveBeenCalledWith("modules-v1.json");
    expect(getBucket).not.toHaveBeenCalledWith("teacher-training-production");
    vi.unstubAllEnvs();
  });
});
