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
  const files = {
    word: { filename: pack.wordFile, contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
    pdf: { filename: pack.pdfFile, contentType: "application/pdf" },
    slides: { filename: pack.slidesFile, contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
  };
  if (format !== "zip") {
    const { filename, contentType } = files[format];
    return { filename, contentType, body: await readFile(path.join(root, filename)) };
  }

  const zip = new JSZip();
  for (const { filename } of Object.values(files)) zip.file(filename, await readFile(path.join(root, filename)));
  for (const filename of pack.extraFiles ?? []) zip.file(filename, await readFile(path.join(root, filename)));
  zip.file("Read-me.txt", [
    `${pack.title} - WeKnow English classroom pack`,
    "Open the editable PowerPoint to teach the lesson. Use the PDF for printing or edit the Word materials to fit your class.",
    pack.materialsLabel + ".",
    pack.note,
    `Teaching page: https://weknowenglish.online/resources/${pack.slug}`,
  ].join("\n\n") + "\n");
  return { filename: `weknow-english-${pack.slug}-classroom-pack.zip`, contentType: "application/zip", body: await zip.generateAsync({ type: "nodebuffer", compression: "STORE" }) };
}
