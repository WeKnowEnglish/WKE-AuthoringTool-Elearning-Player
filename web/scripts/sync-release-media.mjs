/** Restore source media for offline export, or verify the immutable hosted release. */
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
try { process.loadEnvFile(path.join(web, ".env.local")); } catch (error) { if(error.code!=="ENOENT") throw error; }
const raw = process.env.NEXT_PUBLIC_MEDIA_BASE_URL || (process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "") + "/storage/v1/object/public/site_media" : "");
const base = new URL(raw); if(base.protocol!=="https:"||base.username||base.password||base.search||base.hash) throw Error("Configure the approved HTTPS public media base.");
const restore = process.argv.includes("--restore");
const manifests = [JSON.parse(await fs.readFile(path.join(web,"content/released-media/digital-library-v1.json"),"utf8"))];
if(process.argv.includes("--seasonal")) manifests.push(JSON.parse(await fs.readFile(path.join(web,"content/released-media/seasonal-printables-v1.json"),"utf8")));
let verified=0;
for(const manifest of manifests){for(let start=0;start<manifest.files.length;start+=4){await Promise.all(manifest.files.slice(start,start+4).map(async file=>{
 const mediaPath=file.path || "/"+file.filename;
 if(mediaPath.includes("..")||!/^\/[a-zA-Z0-9_./-]+$/.test(mediaPath)||manifest.releasePrefix.includes(".."))throw Error("Invalid release path");
 const url=base.href.replace(/\/+$/, "")+"/"+manifest.releasePrefix+mediaPath;
 const response=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error("Missing released asset: "+mediaPath);
 const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length!==file.bytes||createHash("sha256").update(bytes).digest("hex")!==file.sha256)throw Error("Checksum differs: "+mediaPath);
 if(restore){const target=path.resolve(web,file.path?"public"+file.path:"content/seasonal-printables/"+file.filename);if(!target.startsWith(web+path.sep))throw Error("Asset path outside project");try { const current=await fs.readFile(target);if(createHash("sha256").update(current).digest("hex")!==file.sha256)throw Error("Refusing to replace edited local asset: "+mediaPath); } catch(error) { if(error.code!=="ENOENT")throw error; } await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);}
 verified++;
}));console.log(JSON.stringify({verified,restored:restore}));}}
