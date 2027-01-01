import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { mediaUrl } from "@/lib/media/public-media-url";
import { FREE_GAMES, getFreeGame } from "./catalog";
import { FREE_PLAY_PATH, isFreePlayPath } from "./path";
import { isDocumentNavigation, type ArrivalSignals } from "@/lib/traffic/attribution";
import { isTeacherAnalyticsPage } from "@/lib/seo/google-analytics";
import { publicPageGroup } from "@/lib/traffic/conversion";
import { shouldDeferAppDiagnosticFlush } from "@/lib/app-diagnostics/client";
import { getPublicResourceCatalog } from "@/lib/lesson-plans/public-resource-catalog";

describe("free game room", () => {
  it("offers exactly four curated existing interaction types and ten playable screens", () => {
    expect(FREE_GAMES).toHaveLength(4);
    expect(new Set(FREE_GAMES.map(game => game.id)).size).toBe(4);
    const screens = FREE_GAMES.flatMap(game => game.screens);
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
    const paths = FREE_GAMES.flatMap(game => [game.coverImage, ...game.screens.flatMap(screen =>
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
