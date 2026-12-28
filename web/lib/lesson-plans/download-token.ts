import { createHmac, timingSafeEqual, createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { MINI_SERIES_LIBRARY_ID } from "@/lib/lesson-plans/mini-series-manifest";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type ResourceDownloadTokenPayload = {
  email: string;
  bundleId: typeof MINI_SERIES_LIBRARY_ID;
  expiresAt: number;
};

function signingKey(): string {
  const secret = process.env.RESOURCE_DOWNLOAD_SECRET?.trim();
  if (secret) return `resource-download:${secret}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error("RESOURCE_DOWNLOAD_SECRET is required in production.");
  }
  return "resource-download:dev-only-secret";
}

function signature(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload).digest("base64url");
}

export function createResourceDownloadToken(email: string): string {
  const normalized = email.trim().toLowerCase();
  const payload = JSON.stringify({
      email: normalized,
      bundleId: MINI_SERIES_LIBRARY_ID,
      expiresAt: Date.now() + TOKEN_TTL_MS,
    } satisfies ResourceDownloadTokenPayload);
  // Signed v1 URLs carried a base64-decodable email. New URLs carry only
  // authenticated ciphertext; retain verification of existing links below.
  const key = createHash("sha256").update(signingKey() + ":encrypted:v2").digest();
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  return ["v2", nonce.toString("base64url"), encrypted.toString("base64url"), cipher.getAuthTag().toString("base64url")].join(".");
}

function validPayload(value: Partial<ResourceDownloadTokenPayload>): ResourceDownloadTokenPayload | null {
  if (
    typeof value.email !== "string" ||
    !value.email.includes("@") ||
    value.bundleId !== MINI_SERIES_LIBRARY_ID ||
    typeof value.expiresAt !== "number" ||
    !Number.isFinite(value.expiresAt) ||
    value.expiresAt <= Date.now()
  ) return null;
  return { email: value.email, bundleId: value.bundleId, expiresAt: value.expiresAt };
}

export function verifyResourceDownloadToken(
  token: string | null | undefined,
): ResourceDownloadTokenPayload | null {
  if (!token || token.length > 2048) return null;
  if (token.startsWith("v2.")) {
    try {
      const [version, noncePart, encryptedPart, tagPart, ...rest] = token.split(".");
      if (version !== "v2" || !noncePart || !encryptedPart || !tagPart || rest.length ||
        ![noncePart, encryptedPart, tagPart].every(part => /^[A-Za-z0-9_-]+$/.test(part))) return null;
      const nonce = Buffer.from(noncePart, "base64url");
      const encrypted = Buffer.from(encryptedPart, "base64url");
      const tag = Buffer.from(tagPart, "base64url");
      if (nonce.length !== 12 || tag.length !== 16 ||
        [nonce, encrypted, tag].some((part, index) => part.toString("base64url") !== [noncePart, encryptedPart, tagPart][index])) return null;
      const key = createHash("sha256").update(signingKey() + ":encrypted:v2").digest();
      const decipher = createDecipheriv("aes-256-gcm", key, nonce);
      decipher.setAuthTag(tag);
      const value = JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
      return validPayload(value);
    } catch { return null; }
  }
  const [payload, suppliedSignature, ...rest] = token.split(".");
  if (!payload || !suppliedSignature || rest.length > 0) return null;

  let expected: string;
  try {
    expected = signature(payload);
  } catch {
    return null;
  }

  const suppliedBytes = Buffer.from(suppliedSignature);
  const expectedBytes = Buffer.from(expected);
  if (
    suppliedBytes.length !== expectedBytes.length ||
    !timingSafeEqual(suppliedBytes, expectedBytes)
  ) {
    return null;
  }

  try {
    const value = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Partial<ResourceDownloadTokenPayload>;
    return validPayload(value);
  } catch {
    return null;
  }
}

export const RESOURCE_DOWNLOAD_TOKEN_TTL_MS = TOKEN_TTL_MS;
