import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FLAT_PALETTE_IDS, FLAT_PALETTES } from "./flat-theme-palettes";
import {
  TEACHER_THEME_MODES, TEACHER_THEME_TINTS, TEACHER_CLASSIC_TINTS,
  TEACHER_THEME_DEFAULT, createTeacherThemePreset, persistTeacherThemeSelection,
  persistTeacherThemePresets, readTeacherThemeSelection, readTeacherThemePresets,
  resolveTeacherThemeCssVars,
} from "./teacher-theme";
import { resolveLtcThemeCssVars } from "./activity-builder/ltc-theme";
import { dailyThemeFromTeacherTheme } from "./daily/theme-from-teacher";
import { createSoftChromePresetStore, getSoftChromePreset, SOFT_CHROME_PRESETS } from "./soft-chrome-theme";

const luminance = (hex: string): number => {
  expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
  return [1, 3, 5]
    .map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
};
const contrast = (a: string, b: string) => {
  const one = luminance(a), two = luminance(b);
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
};

describe("flat theme palettes", () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => storage.set(key, val),
      removeItem: (key: string) => storage.delete(key),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("extends the existing tint system without dropping old palette IDs, mode choices, or the default", () => {
    expect(TEACHER_CLASSIC_TINTS).toEqual(["green", "blue", "purple", "orange"]);
    expect(TEACHER_THEME_TINTS).toEqual([...TEACHER_CLASSIC_TINTS, ...FLAT_PALETTE_IDS]);
    expect(TEACHER_THEME_DEFAULT).toEqual({ mode: "light", tint: "purple" });
    expect(TEACHER_THEME_MODES).toEqual(["light", "medium", "sepia", "dark"]);
    expect(new Set(FLAT_PALETTE_IDS.map(id => FLAT_PALETTES[id].page)).size).toBe(5);
  });

  for (const mode of TEACHER_THEME_MODES) {
    for (const tint of FLAT_PALETTE_IDS) {
      it(`${mode}/${tint}: solid tokens, readable text, semantic status, LTC and Daily mappings`, () => {
        const selection = { mode, tint };
        const vars = resolveTeacherThemeCssVars(selection);
        const get = (name: string) => vars["--teacher-" + name];
        const existing = resolveTeacherThemeCssVars({ mode, tint: "blue" });
        const colors = ["bg", "elevated", "panel", "input", "border", "border-strong", "fg", "muted",
          "subtle", "accent", "accent-soft", "accent-fg", "accent-border", "selected-bg",
          "selected-border", "primary-btn", "primary-btn-fg"];
        for (const token of colors) expect(get(token)).toMatch(/^#[0-9a-f]{6}$/i);
        for (const fg of ["fg", "muted", "subtle", "accent"]) {
          for (const bg of ["bg", "elevated", "panel", "input"]) {
            expect(contrast(get(fg), get(bg)), `${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
          }
        }
        for (const [fg, bg] of [["primary-btn-fg", "primary-btn"], ["accent-fg", "accent-soft"],
          ["fg", "selected-bg"], ["warn-fg", "warn-bg"], ["error-fg", "error-bg"], ["danger", "bg"]]) {
          expect(contrast(get(fg), get(bg)), `${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrast(get("selected-border"), get("selected-bg"))).toBeGreaterThanOrEqual(3);
        for (const token of ["warn-bg", "warn-fg", "warn-border", "error-bg", "error-fg", "error-border", "danger"]) {
          expect(get(token)).toBe(existing["--teacher-" + token]);
        }
        if (mode !== "light") expect(get("bg")).toBe(existing["--teacher-bg"]);
        else expect(get("bg")).toBe(FLAT_PALETTES[tint].page);
        const ltc = resolveLtcThemeCssVars(selection);
        for (const token of colors) expect(ltc["--ltc-" + token]).toBe(get(token));
        const daily = dailyThemeFromTeacherTheme(selection);
        if (!("colors" in daily)) throw new Error("Expected Daily colors");
        expect(daily.colors).toMatchObject({
          accent: get("primary-btn"),
          accentText: get("primary-btn-fg"),
          background: get("elevated"),
          backgroundAccent: get("panel"),
          mainAreaBg: get("bg"),
          mainAreaText: get("fg"),
          supportiveText: get("muted"),
        });
      });

      it(`${mode}/${tint}: existing preference and named preset persistence`, () => {
        const next = { mode, tint };
        persistTeacherThemeSelection(next);
        expect(readTeacherThemeSelection()).toEqual(next);
        expect(JSON.parse(localStorage.getItem("wke.ltc.theme.v1")!)).toEqual(next);
        const saved = createTeacherThemePreset("My muted theme", next, "flat-test");
        const old = createTeacherThemePreset("Classic", { mode: "dark", tint: "green" }, "legacy-test");
        persistTeacherThemePresets([old, saved]);
        expect(readTeacherThemePresets()).toEqual([old, saved]);
      });
    }
  }

  it("retains the learner's existing backgrounds with five optional flat backgrounds and independent preference", () => {
    expect(SOFT_CHROME_PRESETS.slice(0, 3).map(p => p.id)).toEqual(["cream", "mist", "sage"]);
    expect(SOFT_CHROME_PRESETS.length).toBe(8);
    const store = createSoftChromePresetStore("student-chrome-bg");
    for (const id of FLAT_PALETTE_IDS) {
      store.persist(id);
      expect(store.getSnapshot()).toBe(id);
      const preset = getSoftChromePreset(id);
      expect(preset.page).toBe(FLAT_PALETTES[id].page);
      expect(contrast("#171717", preset.page)).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#171717", preset.header)).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#52525b", preset.page)).toBeGreaterThanOrEqual(4.5);
    }
    expect(readTeacherThemeSelection()).toEqual(TEACHER_THEME_DEFAULT);
    store.persist("mist");
    expect(store.getSnapshot()).toBe("mist");
    expect(getSoftChromePreset("unknown").id).toBe("cream");
  });
});
