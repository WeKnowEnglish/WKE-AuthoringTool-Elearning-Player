import bundleAnalyzer from "@next/bundle-analyzer";
import path from "node:path";
import { readFileSync } from "node:fs";
const digitalRelease = JSON.parse(readFileSync(new URL("./content/released-media/digital-library-v1.json", import.meta.url), "utf8"));

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: process.env.ANALYZE_OPEN !== "false",
});

const repositoryRoot = path.resolve(process.cwd(), "..");
const exploreHotspotsPlayEntry = path.join(
  repositoryRoot,
  "packages/explore-hotspots-play/src/index.ts",
);
const exploreHotspotsAuthorEntry = path.join(
  repositoryRoot,
  "packages/explore-hotspots-author/src/index.ts",
);

// These local-only endpoints patch source files through process.cwd(). Next's
// file tracer consequently treats the whole web project as a runtime dependency.
// Keep static assets and development artifacts out of their inert production
// functions; each endpoint returns 403 before touching the filesystem in prod.
const devSourceWriterTraceExcludes = ["./public/**/*", "./docs/**/*", "./tmp/**/*"];

function remotePatternFromUrl(raw) {
  if (!raw?.trim()) return undefined;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || !url.hostname) return undefined;
    return {
      protocol: "https",
      hostname: url.hostname,
      pathname: `${url.pathname.replace(/\/$/, "")}/**`,
    };
  } catch {
    return undefined;
  }
}

function supabaseStoragePattern() {
  const patterns = [];
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (supabase) {
    try {
      const host = new URL(supabase).hostname;
      if (host) {
        patterns.push({
          protocol: "https",
          hostname: host,
          pathname: "/storage/v1/object/public/**",
        });
      }
    } catch {
      /* ignore invalid URL */
    }
  }
  const media = remotePatternFromUrl(process.env.NEXT_PUBLIC_MEDIA_BASE_URL);
  if (media && !patterns.some((pattern) => pattern.hostname === media.hostname && pattern.pathname === media.pathname)) {
    patterns.push(media);
  }
  return patterns;
}

/** @type {import("next").NextConfig} */
const nextConfig = {
  // Embed the exact build commit in server bundles. Hostinger does not expose
  // the checked-out Git SHA to the running process after a native Next.js
  // deployment, so runtime-only environment lookup would report development.
  env: {
    WKE_BUILD_COMMIT_SHA:
      process.env.WKE_GIT_COMMIT_SHA?.trim() ||
      process.env.NEXT_PUBLIC_GIT_COMMIT_SHA?.trim() ||
      "development",
  },
  // Hostinger and Docker run the packaged Node.js server.
  output: "standalone",
  // Match the visitor's host before auth/proxy work, including managed hosts
  // that forward the original hostname while using localhost upstream.
  async redirects() {
    return [
      { type: "host", value: "www\\.weknowenglish\\.online" },
      { type: "header", key: "x-forwarded-host", value: "www\\.weknowenglish\\.online(?::443)?" },
    ].map((host) => ({
      source: "/:path*",
      has: [host],
      destination: "https://weknowenglish.online/:path*",
      permanent: true,
    }));
  },
  // The app imports the two local @wke packages from ../packages. Trace from
  // the repository root so Docker's standalone bundle retains any runtime
  // files that Next discovers outside web/.
  outputFileTracingRoot: repositoryRoot,
  serverExternalPackages: ["stripe"],
  outputFileTracingIncludes: {
    "/api/resources/seasonal/*": ["./content/seasonal-printables/*.pdf"],
    "/api/resources/mini-series/download": ["./content/teacher-packs/**/*", "./content/lesson-plans/mini-series/packs/**/*"],
  },
  outputFileTracingExcludes: {
    "/api/dev/apply-letter-fruit-picks": devSourceWriterTraceExcludes,
    "/api/dev/apply-letter-fruit-plot-picks": devSourceWriterTraceExcludes,
    "/api/dev/apply-wke-path-picks": devSourceWriterTraceExcludes,
  },
  // Known released assets fall back to the existing media store; local files win.
  async rewrites() {
    const supabase = (process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim())?.replace(/\/+$/, "");
    const rawBase = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim().replace(/\/+$/, "") ||
      (supabase ? supabase + "/storage/v1/object/public/site_media" : "");
    let base;
    try {
      const parsed = new URL(rawBase);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) return [];
      base = parsed.href.replace(/\/+$/, "");
    } catch {
      return [];
    }
    return { beforeFiles: [], afterFiles: [], fallback: digitalRelease.files.map(file => ({
      source: file.path, destination: base + "/" + digitalRelease.releasePrefix + file.path,
    })) };
  },
  allowedDevOrigins: ["127.0.0.1", "192.168.2.84"],
  transpilePackages: ["@wke/explore-hotspots-play", "@wke/explore-hotspots-author"],
  turbopack: {
    // Local file dependencies live beside web/, outside the auto-detected root.
    root: repositoryRoot,
    resolveAlias: {
      // Node-only ONNX backend used by @huggingface/transformers — stub in browser.
      "onnxruntime-node": "./lib/empty-module.ts",
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@wke/explore-hotspots-play": exploreHotspotsPlayEntry,
      "@wke/explore-hotspots-author": exploreHotspotsAuthorEntry,
      "onnxruntime-node$": false,
    };
    return config;
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
    // Learning-track preview posts can embed recorded vocab audio/images as data URLs.
    // Default proxy buffer is 10MB; a hobbies list with flashcards + letter scramble is ~10.7MB.
    proxyClientMaxBodySize: "32mb",
  },
  headers: async () => {
    const studioOrigins = (
      process.env.STUDIO_FRAME_ANCESTORS?.trim() ||
      "http://localhost:3000 http://localhost:3001 http://127.0.0.1:3000 http://127.0.0.1:3001"
    )
      .split(/\s+/)
      .filter(Boolean)
      .join(" ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          // Allow EDU Studio to embed pilots in the Learning Track Compiler.
          // Prefer CSP frame-ancestors over X-Frame-Options (which cannot list other origins).
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors 'self' ${studioOrigins}`,
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Daily Prebuilt runs in a cross-origin iframe (c.daily.co / *.daily.co).
          // camera=() blocked Chromium students from ever prompting/using A/V;
          // microphone=(self) also blocked mic in that iframe. Allow camera/mic/
          // display-capture broadly so VC works; keep geolocation locked down.
          {
            key: "Permissions-Policy",
            value:
              "camera=*, microphone=*, display-capture=*, geolocation=()",
          },
        ],
      },
      // The last matching rule overrides the general cross-origin policy.
      // Email-link callbacks and the legacy fragment bridge must not send
      // their URL as a referrer, including on same-origin redirects.
      {
        source: "/auth/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      ...supabaseStoragePattern(),
    ],
  },
};

export default withBundleAnalyzer(nextConfig);
