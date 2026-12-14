import assert from "node:assert/strict";
import { test } from "node:test";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server.js";
import config from "../next.config.mjs";

// Exercise Next's real custom-route matcher, including reverse-proxy hosts.
const nextConfig = { redirects: config.redirects };

test("www redirects permanently and retains the full path and campaign query", async () => {
  const response = await unstable_getResponseFromNextConfig({
    url: "https://www.weknowenglish.online/resources/animals?utm_source=newsletter&utm_campaign=beta",
    nextConfig,
  });
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "https://weknowenglish.online/resources/animals?utm_source=newsletter&utm_campaign=beta");
});

test("managed upstream redirects the original www host, including HTTPS port", async () => {
  for (const host of ["www.weknowenglish.online", "www.weknowenglish.online:443"]) {
    const response = await unstable_getResponseFromNextConfig({
      url: "http://localhost:3000/robots.txt",
      headers: { "x-forwarded-host": host },
      nextConfig,
    });
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), "https://weknowenglish.online/robots.txt");
  }
});

test("apex, preview and unrelated hosts are not redirected", async () => {
  for (const host of ["weknowenglish.online", "preview.weknowenglish.online", "www.weknowenglish.online.example.com"]) {
    const response = await unstable_getResponseFromNextConfig({
      url: `https://${host}/resources`,
      headers: { "x-forwarded-host": host },
      nextConfig,
    });
    assert.equal(response.headers.get("location"), null, host);
  }
});
