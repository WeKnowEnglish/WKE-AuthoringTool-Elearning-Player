// Read-only availability, image decoding and audio signal checks; does not certify speech or origin.
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
fs.mkdirSync(".codex-build/library-media-audit", { recursive: true });
const sets = JSON.parse(
  fs.readFileSync("web/content/wke-library/starter-vocabulary.json", "utf8"),
);

const assets = [
  ...new Map(
    [
      ...sets.flatMap((s) =>
        s.entries.flatMap((e) => [
          { url: e.imageUrl, kind: "image" },
          ...[e.audioUrl, e.exampleAudioUrl, e.definitionAudioUrl]
            .filter(Boolean)
            .map((url) => ({ url, kind: "audio" })),
        ]),
      ),
    ].map((a) => [a.url, a]),
  ).values(),
];
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.platform === "win32" ? { channel: "msedge" } : {}),
  });
  const page = await browser.newPage();
  let at = 0;
  const results = [];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (at < assets.length) {
        const asset = assets[at++];
        let result = { ...asset, checkedAt: new Date().toISOString() };
        try {
          const r = await fetch(asset.url, {
            signal: AbortSignal.timeout(25000),
          });
          const bytes = Buffer.from(await r.arrayBuffer());
          result = {
            ...result,
            status: r.status,
            contentType: r.headers.get("content-type"),
            bytes: bytes.length,
            sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
          };
          if (!r.ok) throw Error("HTTP " + r.status);
          const decoded = await page.evaluate(
            async ({ data, kind }) => {
              const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
              if (kind === "image") {
                const bitmap = await createImageBitmap(new Blob([bytes]));
                const size = {
                  decoded: true,
                  width: bitmap.width,
                  height: bitmap.height,
                };
                bitmap.close();
                return size;
              }
              const context = new OfflineAudioContext(1, 1, 16000);
              const audio = await context.decodeAudioData(bytes.buffer);
              const channel = audio.getChannelData(0);
              let peak = 0,
                sum = 0,
                nonQuiet = 0;
              for (const x of channel) {
                peak = Math.max(peak, Math.abs(x));
                sum += x * x;
                if (Math.abs(x) > 0.01) nonQuiet++;
              }
              return {
                decoded: true,
                durationSeconds: audio.duration,
                channels: audio.numberOfChannels,
                sampleRate: audio.sampleRate,
                peak,
                rms: Math.sqrt(sum / channel.length),
                nonQuietFraction: nonQuiet / channel.length,
              };
            },
            { data: bytes.toString("base64"), kind: asset.kind },
          );
          result = { ...result, ...decoded };
        } catch (e) {
          result.error = e.message;
        }
        results.push(result);
      }
    }),
  );
  await browser.close();
  fs.writeFileSync(
    ".codex-build/library-media-audit/asset-checks.json",
    JSON.stringify(results, null, 2),
  );
  console.log(
    JSON.stringify({
      images: results.filter((r) => r.kind === "image").length,
      audio: results.filter((r) => r.kind === "audio").length,
      decoded: results.filter((r) => r.decoded).length,
      errors: results.filter((r) => r.error),
      audioWarnings: results
        .filter(
          (r) =>
            r.kind === "audio" &&
            (!r.durationSeconds ||
              r.durationSeconds < 0.2 ||
              r.rms < 0.003 ||
              r.peak > 0.9999),
        )
        .map((r) => ({
          url: r.url,
          duration: r.durationSeconds,
          rms: r.rms,
          peak: r.peak,
        })),
    }),
  );
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
