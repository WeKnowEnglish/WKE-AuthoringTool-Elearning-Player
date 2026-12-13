import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { parseCompanionResourceId, TEACHER_COMPANIONS } from "./teacher-companions";
import { resolveMiniSeriesDownload } from "./resolve-mini-series-download";
import { miniSeriesDownloadLabel } from "./mini-series-manifest";

describe("teacher companion downloads", () => {
  it.each(["companion:../../secrets:word", "companion:school-things:../pdf", "companion:animals:pdf:extra", "companion:unknown:word", "companion:school%2fthings:zip", "companion:animals:exe"])("rejects unsupported input %s without reading files", async (id) => {
    expect(parseCompanionResourceId(id)).toBeNull();
    expect(await resolveMiniSeriesDownload(id)).toBeNull();
  });

  it.each(TEACHER_COMPANIONS)("serves the Word, PDF, editable PowerPoint and ZIP for $title", async (pack) => {
    const word = await resolveMiniSeriesDownload(`companion:${pack.slug}:word`);
    const pdf = await resolveMiniSeriesDownload(`companion:${pack.slug}:pdf`);
    const slides = await resolveMiniSeriesDownload(`companion:${pack.slug}:slides`);
    const bundle = await resolveMiniSeriesDownload(`companion:${pack.slug}:zip`);
    expect(word?.filename).toBe(pack.wordFile);
    expect(pdf?.contentType).toBe("application/pdf");
    expect(pdf?.body.subarray(0, 5).toString()).toBe("%PDF-");
    expect((await JSZip.loadAsync(word!.body)).file("word/document.xml")).not.toBeNull();
    expect(slides?.filename).toBe(pack.slidesFile);
    expect(slides?.contentType).toBe("application/vnd.openxmlformats-officedocument.presentationml.presentation");
    const pptx = await JSZip.loadAsync(slides!.body);
    expect(pptx.file("ppt/presentation.xml")).not.toBeNull();
    expect(Object.keys(pptx.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name)).length).toBeGreaterThanOrEqual(10);
    const zip = await JSZip.loadAsync(bundle!.body);
    expect(Object.keys(zip.files).sort()).toEqual([pack.wordFile, pack.pdfFile, pack.slidesFile, ...(pack.extraFiles ?? []), "Read-me.txt"].sort());
    expect((await zip.file(pack.wordFile)!.async("nodebuffer")).equals(word!.body)).toBe(true);
    expect((await zip.file(pack.pdfFile)!.async("nodebuffer")).equals(pdf!.body)).toBe(true);
    expect((await zip.file(pack.slidesFile)!.async("nodebuffer")).equals(slides!.body)).toBe(true);
    expect(word!.body.equals(await readFile(path.join(process.cwd(), "content/teacher-packs", pack.slug, pack.wordFile)))).toBe(true);
    expect(miniSeriesDownloadLabel(`companion:${pack.slug}:word`)).toBe(`${pack.title} companion (Word)`);
    expect(miniSeriesDownloadLabel(`companion:${pack.slug}:slides`)).toBe(`${pack.title} companion (PowerPoint)`);
  });

  it("keeps the existing full twelve-plan collection intact", async () => {
    const result = await resolveMiniSeriesDownload("library");
    const zip = await JSZip.loadAsync(result!.body);
    expect(Object.keys(zip.files).filter((name) => name.endsWith(".docx"))).toHaveLength(12);
  });
});
