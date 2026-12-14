// This retired WordPress course has no equivalent replacement in the current
// catalog. Keep the exact legacy URL gone; other course URLs retain normal 404s.
const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Robots-Tag": "noindex, follow",
  "Cache-Control": "public, max-age=3600",
};

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow"><title>Course retired | WeKnow English</title>
<style>body{margin:0;background:#f7f7fa;color:#202333;font:1.125rem/1.6 system-ui,sans-serif}main{max-width:36rem;margin:10vh auto;padding:1.5rem}a{color:#6500cc;text-underline-offset:.2em}nav{display:flex;flex-wrap:wrap;gap:1rem}nav a{display:inline-flex;align-items:center;min-height:44px}h1{line-height:1.2}p{max-width:55ch}</style>
</head><body><main><a href="/">WeKnow English</a><h1>This course has retired</h1>
<p>The Starters Pre-A1 course is no longer available. Explore our current resources or open your student learning space.</p>
<nav aria-label="Next steps"><a href="/resources">Browse current resources</a><a href="/students">Student sign in</a></nav>
</main></body></html>`;

export function GET() {
  return new Response(html, { status: 410, headers });
}

export function HEAD() {
  return new Response(null, { status: 410, headers });
}
