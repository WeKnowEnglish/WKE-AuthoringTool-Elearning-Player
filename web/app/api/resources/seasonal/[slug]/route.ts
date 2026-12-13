import { mediaUrl } from "@/lib/media/public-media-url";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

// Only the listed printable books are downloadable through this route.
// The slug never participates in the filesystem path.
const FILES = new Map([
  ["christmas-coloring-pages", "WeKnow-English-Christmas-and-Cosy-Winter-Colouring-Book.pdf"],
  ["christmas-winter-worksheets-ks1", "WeKnow-English-Christmas-and-Cosy-Winter-KS1.pdf"],
  ["christmas-winter-worksheets-ks2", "WeKnow-English-Christmas-and-Cosy-Winter-KS2.pdf"],
  ["christmas-winter-maths-worksheets", "WeKnow-English-Christmas-and-Cosy-Winter-Maths-Activity-Book.pdf"],
  ["winter-science-worksheets", "WeKnow-English-Winter-Science-Lab-KS1-KS2.pdf"],
]);

export const runtime = "nodejs";

type Context = { params: Promise<{ slug: string }> };

function unavailable(status: 404 | 503, head: boolean) {
  return new Response(head ? null : status === 404 ? "Printable not found." : "Printable unavailable. Please try again later.", {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

function pdfHeaders(filename: string, length: string | number) {
  return {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Length": String(length),
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
    // Index the descriptive teacher page, not a second PDF result.
    "X-Robots-Tag": "noindex",
  };
}

/**
 * Optional deployment mode for a source bundle with a strict size cap.
 * The operator supplies an HTTPS folder in an approved media store.
 * Browser inputs never select the upstream URL, redirects, or object key.
 */
async function serveFromStorage(filename: string, head: boolean) {
  const rawBase = process.env.WKE_SEASONAL_PDF_BASE_URL?.trim() || mediaUrl("/assets/seasonal-printables/20261213-v1");
  if (!rawBase) return unavailable(503, head);
  try {
    const base = new URL(rawBase);
    if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
      return unavailable(503, head);
    }
    base.pathname = base.pathname.replace(/\/+$/, "") + "/";
    const upstream = await fetch(new URL(encodeURIComponent(filename), base), {
      method: head ? "HEAD" : "GET",
      cache: "no-store",
      headers: { "Accept-Encoding": "identity" },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const length = upstream.headers.get("content-length");
    if (
      !upstream.ok ||
      upstream.headers.get("content-type")?.split(";")[0]?.trim() !== "application/pdf" ||
      !length || !/^\d+$/.test(length) || Number(length) <= 0 || Number(length) > 15_000_000 ||
      (!head && !upstream.body)
    ) {
      await upstream.body?.cancel();
      return unavailable(503, head);
    }
    return new Response(head ? null : upstream.body, {
      headers: pdfHeaders(filename, length),
    });
  } catch {
    return unavailable(503, head);
  }
}

async function serve(context: Context, head = false) {
  const filename = FILES.get((await context.params).slug);
  if (!filename) return unavailable(404, head);
  const path = join(process.cwd(), "content", "seasonal-printables", filename);

  try {
    const contents = head ? null : new Uint8Array(await readFile(path));
    const length = contents?.byteLength ?? (await stat(path)).size;
    return new Response(contents, {
      headers: pdfHeaders(filename, length),
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return serveFromStorage(filename, head);
    throw error;
  }
}

export function GET(_request: Request, context: Context) {
  return serve(context);
}

export function HEAD(_request: Request, context: Context) {
  return serve(context, true);
}
