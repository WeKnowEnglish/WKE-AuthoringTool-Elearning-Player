import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import config from "../next.config.mjs";

const release = JSON.parse(readFileSync(new URL("../content/released-media/digital-library-v1.json", import.meta.url)));
const keys = ["NEXT_PUBLIC_MEDIA_BASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"];
let original;
beforeEach(() => {
  original = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
});
afterEach(() => {
  for (const key of keys) {
    if (original[key] === undefined) delete process.env[key];
    else process.env[key] = original[key];
  }
});

async function expectRelease(base) {
  const rules = await config.rewrites();
  assert.equal(rules.fallback.length, release.files.length);
  for (const [i, file] of release.files.entries()) {
    assert.deepEqual(rules.fallback[i], { source: file.path, destination: `${base}/${release.releasePrefix}${file.path}` });
  }
}

test("accepts an uppercase HTTPS project URL used by the hosted preview", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "HTTPS://VMQVHZGHFBWCFNXITTTA.SUPABASE.CO/";
  await expectRelease("https://vmqvhzghfbwcfnxittta.supabase.co/storage/v1/object/public/site_media");
});
test("supports the server-only project URL when public build variables are absent", async () => {
  process.env.SUPABASE_URL = "HTTPS://VMQVHZGHFBWCFNXITTTA.SUPABASE.CO";
  await expectRelease("https://vmqvhzghfbwcfnxittta.supabase.co/storage/v1/object/public/site_media");
});
test("preserves an explicit media base and only rewrites released files", async () => {
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL = "HTTPS://MEDIA.EXAMPLE.TEST/site_media/";
  process.env.SUPABASE_URL = "https://other.example.test";
  await expectRelease("https://media.example.test/site_media");
});
test("does not create remote rewrites for malformed or credential-bearing bases", async () => {
  for (const base of ["", "not-a-url", "http://media.example.test", "https://user:password@media.example.test", "https://media.example.test/?token=invalid", "https://media.example.test/#fragment"]) {
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL = base;
    assert.deepEqual(await config.rewrites(), []);
  }
});
