/** From web/: node scripts/build-digital-pack-offline.mjs <output.html> <pack-id> [<pack-id> ...] */
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";

const [target, ...ids] = process.argv.slice(2);
if (!target?.endsWith(".html") || !ids.length || new Set(ids).size !== ids.length || ids.some(id => !/^[a-z0-9-]+$/.test(id))) {
  throw new Error("Supply one output HTML file and one or more distinct digital pack IDs.");
}
const root = process.cwd();
const packData = await Promise.all(ids.map(async id => {
  const pack = JSON.parse(await readFile(`content/digital-packs/${id}.json`, "utf8"));
  if (pack.id !== id) throw new Error(`Pack id differs from filename: ${id}`);
  return pack;
}));
const imagesAndSounds = new Map();

async function embed(src) {
  if (!/^\/wke-preview\/[a-z0-9-]+\/[a-z0-9-]+\.(mp3|webp)$/.test(src)) throw new Error(`Unsupported local asset: ${src}`);
  if (!imagesAndSounds.has(src)) {
    const mime = src.endsWith(".mp3") ? "audio/mpeg" : "image/webp";
    imagesAndSounds.set(src, `data:${mime};base64,${(await readFile(path.join("public",src))).toString("base64")}`);
  }
  return imagesAndSounds.get(src);
}
for (const pack of packData) {
  for (const card of Object.values(pack.cards)) {card.image=await embed(card.image);card.audio=await embed(card.audio);}
  for (const lesson of pack.lessons) for (const activity of lesson.activities) for (const item of activity.items ?? []) if (item.audio) item.audio=await embed(item.audio);
}

const bootstrap = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DigitalPackPlayer } from "./components/digital-packs/PackPlayer";
import packs from "offline-packs";
function Library() {
  const [selected, setSelected] = useState(0);
  const [visited, setVisited] = useState(() => new Set([0]));
  function select(i) {
    if (i===selected) return;
    document.querySelectorAll("#app audio").forEach(audio=>audio.pause());
    setVisited(old => old.has(i) ? old : new Set([...old,i]));
    setSelected(i);
  }
  return <>
    {packs.length>1 && <nav className="mb-4 grid gap-2 sm:grid-cols-3" aria-label="Choose a pack">
      {packs.map((p,i)=><button key={p.id} type="button" aria-pressed={selected===i} data-pack={p.id}
        className={"min-h-11 rounded-xl border border-violet-200 px-3 py-2 text-left text-sm font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-700 " + (selected===i?"bg-violet-700 text-white":"bg-white text-violet-950")}
        onClick={()=>select(i)}>{p.subtitle}</button>)}
    </nav>}
    {packs.map((p,i)=>visited.has(i) && <div hidden={selected!==i} key={p.id}><DigitalPackPlayer pack={p}/></div>)}
  </>;
}
createRoot(document.getElementById("app")).render(<Library/>);
`;
const output=await build({
  stdin:{contents:bootstrap,resolveDir:root,loader:"tsx"}, jsx:"automatic", bundle:true, write:false, minify:true, legalComments:"inline",
  define:{"process.env.NODE_ENV":'"production"'},
  plugins:[{name:"offline-assets",setup(b){
    b.onResolve({filter:/^(next\/image|offline-packs)$/},a=>({path:a.path,namespace:"offline"}));
    b.onLoad({filter:/.*/,namespace:"offline"},a=>a.path==="offline-packs"?{contents:JSON.stringify(packData),loader:"json"}:
     {contents:'export default function Picture({unoptimized,...props}){return <img {...props}/>}',loader:"jsx",resolveDir:root});
  }}],
});
const sheet=await postcss([tailwindcss({base:root,optimize:true})]).process(
  '@import "tailwindcss" source(none); @source "./components/digital-packs/PackPlayer.tsx"; @source "./scripts/build-digital-pack-offline.mjs";',
  {from:path.join(root,".digital-pack-offline.css")},
);
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WeKnow English · Offline Digital Packs</title>
<style>${sheet.css}
body{background:#f8f5ff;color:#1d1730;font-family:system-ui,sans-serif}
.frame{width:min(calc(100% - 24px),1024px);margin:20px auto 48px}
.brand{margin:0 0 14px;font-weight:800;color:#49308b}.note{margin-top:1.25rem;font-size:14px;color:#514766}
</style><body><main class="frame"><p class="brand">WeKnow English · Offline classroom packs</p><div id="app"></div>
<noscript>Open this HTML in a browser with JavaScript enabled, not a file preview.</noscript>
<p class="note">No account, microphone or network is needed. Notes stay in this tab as you switch topics. Download notes before refreshing or closing.</p>
</main><script>${output.outputFiles[0].text.replace(/<\/script/gi,"<\\/script")}</script></body></html>`;
await writeFile(target,html);
console.log(`${Buffer.byteLength(html)} bytes · ${packData.length} pack(s) · ${imagesAndSounds.size} embedded media files`);
