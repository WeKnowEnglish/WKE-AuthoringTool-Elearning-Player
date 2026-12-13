import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  MEDIA_LIBRARY_TABS,
  canSeeLexiconCurationTools,
  parseMediaLibraryTab,
} from "@/lib/media/media-library-tabs";

describe("media library tabs", () => {
  it("offers Browse library, My uploads and Upload", () => {
    expect(MEDIA_LIBRARY_TABS.map((tab) => tab.label)).toEqual(["Browse library", "My uploads", "Upload"]);
  });
  it("parses the tab and keeps legacy scope=mine links working", () => {
    expect(parseMediaLibraryTab({})).toBe("browse");
    expect(parseMediaLibraryTab({ tab: "upload" })).toBe("upload");
    expect(parseMediaLibraryTab({ tab: "mine" })).toBe("mine");
    expect(parseMediaLibraryTab({ scope: "mine" })).toBe("mine");
    expect(parseMediaLibraryTab({ tab: "bogus" })).toBe("browse");
  });
  it("hides lexicon curation from normal teachers", () => {
    expect(canSeeLexiconCurationTools(false)).toBe(false);
    expect(canSeeLexiconCurationTools(true)).toBe(true);
  });
});

describe("/teacher/media page structure", () => {
  const page = readFileSync(path.resolve(__dirname, "../../app/teacher/(secure)/media/page.tsx"), "utf8");
  const grid = readFileSync(path.resolve(__dirname, "../../components/teacher/media/MediaAssetGrid.tsx"), "utf8");
  it("gates the lexicon queue behind the admin check", () => {
    expect(page).toMatch(/canSeeLexiconCurationTools\(/);
    expect(page).toMatch(/showLexiconTools \? \(\s*<MediaLexiconMatchQueuePanel/);
  });
  it("only renders the upload card on the Upload tab", () => {
    expect(page).toMatch(/tab === "upload" \?/);
  });
  it("uses comfortable hit areas and no sub-12px text on asset cards", () => {
    expect(grid).not.toMatch(/text-\[(9|10|11)px\]/);
    expect(grid).toMatch(/min-h-\[36px\]/);
  });
});
