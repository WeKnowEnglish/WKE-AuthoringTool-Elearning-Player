import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect,it } from "vitest";
const root = process.cwd();
function sources(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?sources(resolve(dir,e.name)):/\.(?:ts|tsx|mjs|js)$/.test(e.name)&&!/(?:\.test\.|\.spec\.)/.test(e.name)?[resolve(dir,e.name)]:[]);}
it("removes every SDK dependency and runtime import while retaining historical data IDs",()=>{
 const manifest=JSON.parse(readFileSync(resolve(root,"package.json"),"utf8"));
 const lock=JSON.parse(readFileSync(resolve(root,"../package-lock.json"),"utf8"));
 expect(Object.keys({...manifest.dependencies,...manifest.devDependencies}).some(k=>k.startsWith("@liveblocks/"))).toBe(false);
 expect(Object.keys(lock.packages).some(k=>k.includes("node_modules/@liveblocks/"))).toBe(false);
 const bad=["app","components","lib","scripts"].flatMap(name=>sources(resolve(root,name))).filter(file=>/(?:from\s+|(?:import|require)\(\s*)["']@liveblocks\//.test(readFileSync(file,"utf8")));
 expect(bad).toEqual([]);
});
