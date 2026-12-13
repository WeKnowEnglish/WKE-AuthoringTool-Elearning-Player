import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import release from "@/content/released-media/digital-library-v1.json";
const released = new Map(release.files.map(file => [file.path, file]));
/** A fresh checkout may use immutable hosted assets. The release gate separately
 * verifies their public bytes; local copies, when present, must match the manifest. */
export function hasDigitalMediaSource(src: string): boolean {
  if (!/^\/wke-preview\/[a-z0-9-]+\/[a-z0-9-]+\.(mp3|webp)$/.test(src)) return false;
  const registered = released.get(src);
  const local = join(process.cwd(), "public", src);
  if (existsSync(local)) return !registered || createHash("sha256").update(readFileSync(local)).digest("hex") === registered.sha256;
  return Boolean(registered && registered.bytes > 0 && /^[a-f0-9]{64}$/.test(registered.sha256));
}
