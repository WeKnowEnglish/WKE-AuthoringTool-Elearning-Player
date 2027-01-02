import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { COMPANION_GAMES } from "./companion-games";
import artManifest from "./companion-art-manifest.json";
import releasedMedia from "@/content/released-media/digital-library-v1.json";
import { mediaUrl } from "@/lib/media/public-media-url";
import { FREE_GAMES, getFreeGame } from "./catalog";
import { FREE_PLAY_PATH, isFreePlayPath, freePlayPackId, freePlayHref, companionPlayHref, COMPANION_PLAY_SLUGS, ORIGINAL_FREE_GAME_IDS } from "./path";
import { isDocumentNavigation, type ArrivalSignals } from "@/lib/traffic/attribution";
import { isTeacherAnalyticsPage } from "@/lib/seo/google-analytics";
import { publicPageGroup } from "@/lib/traffic/conversion";
import { shouldDeferAppDiagnosticFlush } from "@/lib/app-diagnostics/client";
import { getPublicResourceCatalog } from "@/lib/lesson-plans/public-resource-catalog";

const originalGames = FREE_GAMES.filter(game => game.id !== undefined && ORIGINAL_FREE_GAME_IDS.some(id => id === game.id));
describe("free game room", () => {
  it("preserves the four original games and adds exactly six curated companion games", () => {
    expect(FREE_GAMES).toHaveLength(10);
    expect(new Set(FREE_GAMES.map(game => game.id)).size).toBe(10);
    expect(originalGames.map(game => game.id)).toEqual([...ORIGINAL_FREE_GAME_IDS]);
    expect(COMPANION_GAMES.map(game => game.id)).toEqual([...COMPANION_PLAY_SLUGS]);
    const screens = originalGames.flatMap(game => game.screens);
    expect(screens).toHaveLength(10);
    expect(new Set(screens.map(screen => screen.subtype))).toEqual(new Set(["memory", "letter_mixup", "drag_sentence", "mc_quiz"]));
    for (const game of FREE_GAMES) {
      expect(getFreeGame(game.id)).toBe(game);
      expect(game.screens.length).toBeGreaterThan(0);
      expect(game.teacherTip).not.toBe("");
    }
    expect(getFreeGame("private/lesson")).toBeUndefined();
  });
  it("has unambiguous objective answers, complete word banks, and distinct memory clues", () => {
    for (const screen of FREE_GAMES.flatMap(game => game.screens)) {
      if (screen.subtype === "memory") {
        expect(new Set(screen.pairs.map(pair => pair.id)).size).toBe(screen.pairs.length);
        expect(new Set(screen.pairs.map(pair => pair.clue)).size).toBe(screen.pairs.length);
      }
      if (screen.subtype === "mc_quiz") {
        expect(screen.options.filter(option => option.id === screen.correct_option_id)).toHaveLength(1);
        expect(new Set(screen.options.map(option => option.label)).size).toBe(screen.options.length);
      }
      if (screen.subtype === "drag_sentence") {
        expect([...screen.word_bank].sort()).toEqual([...screen.correct_order].sort());
        expect(screen.sentence_slots.length).toBe(screen.correct_order.length);
      }
      if (screen.subtype === "letter_mixup") {
        expect(screen.items.every(item => /^[a-z]+$/.test(item.target_word) && item.hint)).toBe(true);
      }
    }
  });
  it("ships only local, optimized WebP art referenced by the four games", () => {
    const paths = originalGames.flatMap(game => [game.coverImage, ...game.screens.flatMap(screen =>
      screen.subtype === "memory" ? screen.pairs.map(pair => pair.image_url) :
      screen.subtype === "drag_sentence" ? [screen.image_url] : []
    )]);
    expect(paths).toHaveLength(11);
    expect(new Set(paths).size).toBe(11);
    for (const path of paths) {
      expect(path).toMatch(/^\/free-notebook-art\/(covers|animals|routines)\/[a-z-]+\.webp$/);
      expect(mediaUrl(path)).toBe(path);
      const bytes = readFileSync(new URL("../../public" + path, import.meta.url));
      expect(bytes.length).toBeLessThan(100_000);
      expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
    }
  });
  it("keeps the source vocabulary, sample questions and open speaking expectations aligned", () => {
    const words = (id: string) => TEACHER_COMPANIONS.find(pack=>pack.slug===id)!.words.split(";")[0].split(", ").map(word=>word.trim());
    const pairedWords = (id: string) => getFreeGame(id)!.screens.flatMap(screen=>screen.subtype==="memory" ? screen.pairs.map(pair=>pair.word) : []);
    const deck = getFreeGame("school-things")!.screens.find(screen=>screen.subtype==="flashcards");
    expect(deck?.cards.map(card=>card.faces.word?.split(" / ")[0])).toEqual(words("school-things"));
    expect(deck?.cards[1].faces.word).toBe("rubber / eraser");
    expect(pairedWords("animals").sort()).toEqual(words("animals").sort());
    expect(pairedWords("fruit-and-vegetables").map(w=>(({apple:"apples",banana:"bananas",orange:"oranges",tomato:"tomatoes",carrot:"carrots",potato:"potatoes"} as Record<string,string>)[w] ?? w)).sort()).toEqual(words("fruit-and-vegetables").sort());
    expect(pairedWords("around-town").sort()).toEqual(words("around-town").sort());
    const routines = getFreeGame("daily-routines")!.screens.filter(screen=>screen.subtype==="drag_sentence");
    expect(routines.slice(0,2).map(screen=>screen.correct_order)).toEqual([
      ["wake up","brush my teeth","eat breakfast"], ["wake up","eat breakfast","brush my teeth"],
    ]);
    expect(routines.slice(2).map(screen=>screen.correct_order.join(" "))).toEqual(["I get dressed.","I go to school."]);
    const sort = getFreeGame("clothes-for-the-weather")!.screens.find(screen=>screen.subtype==="sorting_game");
    expect(sort?.objects.map(item=>[item.display.text,item.target_container_id])).toEqual([
      ["warm jacket","warm"], ["warm gloves","warm"], ["waterproof raincoat","dry"], ["waterproof rain boots","dry"], ["light shirt","cool"], ["light shorts","cool"],
    ]);
    for (const id of ["fruit-and-vegetables","around-town"]) {
      const pack = TEACHER_COMPANIONS.find(item=>item.slug===id)!;
      const quiz = getFreeGame(id)!.screens.filter(screen=>screen.subtype==="mc_quiz");
      expect(quiz).toHaveLength(pack.sample!.questions.length);
      for (const [index,screen] of quiz.entries()) {
        const q = pack.sample!.questions[index];
        expect(screen.question).toBe(q.prompt);
        expect(screen.options.map(o=>o.label)).toEqual(q.options);
        expect(screen.options.find(o=>o.id===screen.correct_option_id)?.label).toBe(q.answer);
        expect(screen.notebook?.feedback).toBe(q.feedback);
        if(q.optionImages) expect(Object.values(screen.notebook!.optionImages!)).toEqual(q.optionImages);
      }
    }
    for (const game of COMPANION_GAMES) expect(game.talk?.prompt).toBeTruthy();
    expect(getFreeGame("clothes-for-the-weather")!.talk?.examples?.length).toBeGreaterThan(1);
  });
  it("serves every companion picture locally and verifies its reused release bytes", () => {
    const assetPaths = new Set<string>();
    function add(value?:string) { if(value) assetPaths.add(value); }
    for(const game of COMPANION_GAMES) {
      add(game.coverImage);add(game.talk?.image?.src);
      for(const screen of game.screens) {
        if("image_url" in screen) add(screen.image_url);
        if(screen.subtype==="memory") screen.pairs.forEach(pair=>add(pair.image_url));
        if(screen.subtype==="flashcards") screen.cards.forEach(card=>add(card.faces.picture_url));
        if(screen.subtype==="sorting_game") [...screen.objects,...screen.containers].forEach(item=>add(item.display.image_url));
        Object.values(screen.notebook?.optionImages ?? {}).flat().forEach(add);
      }
    }
    expect(artManifest).toHaveLength(30);
    for(const entry of artManifest) {
      expect(assetPaths.has(entry.local)).toBe(true);
      expect(releasedMedia.files.find(file=>file.path===entry.source)).toMatchObject({sha256:entry.sha256,bytes:entry.bytes});
      const bytes=readFileSync(new URL("../../public"+entry.local,import.meta.url));
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(entry.sha256);
      expect(bytes.length).toBe(entry.bytes);
    }
    for(const path of assetPaths) {
      expect(path).toMatch(/^\/(?:free-notebook-art\/companions\/|resources\/classroom-checks\/|wke-preview\/daily-routines\/)[a-z0-9/_-]+\.(?:webp|svg)$/);
      expect(mediaUrl(path)).toBe(path);
      const bytes=readFileSync(new URL("../../public"+path,import.meta.url));
      expect(bytes.length).toBeGreaterThan(0);
    }
  });
  it("allows only exact curated packs in shareable query links", () => {
    for(const game of FREE_GAMES) {
      const href=freePlayHref(game.id)!;
      expect(href).toBe(FREE_PLAY_PATH+"?pack="+game.id);
      expect(freePlayPackId(new URL(href,"https://weknowenglish.online").search)).toBe(game.id);
    }
    for(const id of COMPANION_PLAY_SLUGS) expect(companionPlayHref(id)).toBe(freePlayHref(id));
    expect(companionPlayHref("animal-memory")).toBeUndefined();
    for(const value of ["pack=unknown","pack=%2Fapi%2Fsecret","pack=school-things&pack=animals","pack=School-Things","pack="]) expect(freePlayPackId("?"+value)).toBeUndefined();
  });
  it("excludes anonymous learning from adult tracking while preserving resource discovery", () => {
    const signals: ArrivalSignals = {method: "GET", pathname: FREE_PLAY_PATH, searchParams: new URLSearchParams("utm_source=tests"), host:"weknowenglish.online", referer:null, accept:"text/html", secFetchDest:"document", purpose:null, nextRouterPrefetch:null,rsc:null};
    for (const path of [FREE_PLAY_PATH, FREE_PLAY_PATH + "/"]) {
      expect(isFreePlayPath(path)).toBe(true);
      expect(isDocumentNavigation({...signals,pathname:path})).toBe(false);
      expect(isTeacherAnalyticsPage("weknowenglish.online",path)).toBe(false);
      expect(publicPageGroup(path)).toBeNull();
      expect(shouldDeferAppDiagnosticFlush(path)).toBe(true);
    }
    expect(isFreePlayPath("/resources")).toBe(false);
    expect(isDocumentNavigation({...signals,pathname:"/resources"})).toBe(true);
    expect(getPublicResourceCatalog().find(item => item.href===FREE_PLAY_PATH)).toMatchObject({category:"Games & activities",access:"Open access", formats:["Online"]});
  });
});
