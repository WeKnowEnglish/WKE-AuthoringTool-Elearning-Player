import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { parseCompanionResourceId } from "./teacher-companions";
import type { ResolvedMiniSeriesDownload } from "./resolve-mini-series-download";

export async function resolveCompanionDownload(resourceId: string): Promise<ResolvedMiniSeriesDownload | null> {
  const ref = parseCompanionResourceId(resourceId);
  if (!ref) return null;
  const { pack, format } = ref;
  const root = path.join(process.cwd(), "content", "teacher-packs", pack.slug);
  if (format !== "zip") {
    const filename = format === "word" ? pack.wordFile : pack.pdfFile;
    return { filename, body: await readFile(path.join(root, filename)), contentType: format === "word" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf" };
  }
  const zip = new JSZip();
  for (const filename of [pack.wordFile, pack.pdfFile]) zip.file(filename, await readFile(path.join(root, filename)));
  zip.file("Read-me.txt", `${pack.title} - WeKnow English review copy\n\nSix-page teaching companion: guide, eight picture cards, matching worksheet, supported speaking/writing and answer key. Edit the Word file; use the PDF for printing.\n\n${pack.note}\n\nMatching online practice requires a teacher account: https://weknowenglish.online/teacher/activity-builder/library/${pack.activityId}\n`);
  // DOCX and PDF assets are already compressed; avoid recompressing megabytes per request.
  return { filename: `weknow-english-${pack.slug}-review-pack.zip`, contentType: "application/zip", body: await zip.generateAsync({ type: "nodebuffer", compression: "STORE" }) };
}
