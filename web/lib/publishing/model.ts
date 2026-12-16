export const bucket = "wke-marketing-private";
export const table = "marketing_publications";
export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const validSlug = (slug: string) => slug.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
export const assetMime = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
} as const;
export type Ext = keyof typeof assetMime;
export type Edition = {
  title: string;
  description: string;
  body: string;
  kind: "article" | "resource";
  image: string | null;
  alt: string;
  pdf: string | null;
};
export type Entry = {
  id: string;
  slug: string;
  draft: Edition;
  published: Edition | null;
  revision: number;
};
export function assetExt(key: string): Ext | null {
  const [name, ext, extra] = key.split(".");
  if (extra !== undefined || !uuid.test(name) || !Object.hasOwn(assetMime, ext)) return null;
  return ext as Ext;
}
export function isListedAsset(edition: Edition, key: string) {
  const ext = assetExt(key);
  return Boolean(ext && (ext === "pdf" ? edition.pdf === key : edition.image === key));
}

export function detectAsset(bytes: Uint8Array): Ext | null {
  const match = (offset: number, sig: number[]) => sig.every((v, i) => bytes[offset + i] === v);
  if (match(0, [0x25,0x50,0x44,0x46,0x2d])) return "pdf";
  if (match(0, [0xff,0xd8,0xff])) return "jpg";
  if (match(0, [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])) return "png";
  if (match(0, [82,73,70,70]) && match(8, [87,69,66,80])
    && (match(12,[86,80,56,32]) || match(12,[86,80,56,76]) || match(12,[86,80,56,88]))) return "webp";
  return null;
}
