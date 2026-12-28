import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const web = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !(await fs.stat(path.join(web, 'package.json')).catch(() => null))) throw new Error('Usage: node creation-browser-fixture.mjs <isolated-web-root> <output-directory>');
const output = path.resolve(process.argv[3] || 'outputs/creation-flow/browser-fixture');
await fs.mkdir(output, { recursive: true });
const require = createRequire(path.join(web, 'package.json'));
const { build } = require('esbuild');
const ts = require('typescript');
const slash = value => value.replaceAll('\\', '/');
const boundary = {
 name: 'offline-fixture-boundaries',
 setup(b) {
  b.onResolve({ filter: /^next\/(image|link|dynamic|navigation)$/ }, args => ({ path: args.path, namespace: 'fixture' }));
  b.onResolve({ filter: /^@\/lib\/activity-library$/ }, () => ({ path: 'library', namespace: 'fixture' }));
  b.onResolve({ filter: /^@\/components\/teacher\/AssignStudioActivityHomeworkOverlay$/ }, () => ({ path: 'assignment', namespace: 'fixture' }));
  b.onResolve({ filter: /^@\// }, args => { const base=path.join(web,args.path.slice(2));const resolved=['','.ts','.tsx','.js','/index.ts','/index.tsx'].map(suffix=>base+suffix).find(candidate=>existsSync(candidate)&&!(!path.extname(candidate)));return resolved?{path:resolved}:undefined; });
  b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => {
   const contents = args.path === 'next/link' ? `import React from 'react';export function useLinkStatus(){return {pending:false}} export default function Link({children,...props}){return <a {...props}>{children}</a>}`
   : args.path === 'next/image' ? `import React from 'react';export default function Image({fill,priority,unoptimized,quality,loader,placeholder,blurDataURL,...props}){return <img {...props}/ >}`
   : args.path === 'next/dynamic' ? `import React,{lazy,Suspense} from 'react';export default function dynamic(loader){const Component=lazy(()=>loader().then(value=>({default:value.default??value})));return props=><Suspense fallback={<p>Loading player…</p>}><Component {...props}/></Suspense>}`
   : args.path === 'next/navigation' ? `export const useRouter=()=>({push:url=>location.assign(url),replace:url=>location.replace(url),refresh:()=>location.reload(),prefetch:()=>{}});export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);export const useParams=()=>({});export const redirect=url=>{location.assign(url)};export const notFound=()=>{throw Error('Not found')};`
   : args.path === 'assignment' ? `import React from 'react';export function AssignStudioActivityHomeworkOverlay(){return <p>Fixture stops before assignment delivery.</p>}`
   : `export * from ${JSON.stringify(slash(path.join(web,'lib/activity-library/vocabulary-list-studio.ts')))};export * from ${JSON.stringify(slash(path.join(web,'lib/activity-library/compile-quizzes-from-vocab-studio.ts')))};`;
   return { contents, loader: 'tsx', resolveDir: web };
  });
  b.onLoad({ filter: /[\\/]lib[\\/]actions[\\/].*\.ts$/ }, async args => {
   const source = await fs.readFile(args.path, 'utf8');
   const ast = ts.createSourceFile(args.path, source, ts.ScriptTarget.Latest, true);
   const names = [];
   for (const node of ast.statements) {
    if (!node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isFunctionDeclaration(node) && node.name) names.push(node.name.text);
    if (ts.isVariableStatement(node)) for (const declaration of node.declarationList.declarations) if (ts.isIdentifier(declaration.name)) names.push(declaration.name.text);
   }
   return { contents: names.map(name => name === 'enrichVocabListMediaFromLexicon' ? `export async function ${name}(document){return document}` : `export async function ${name}(){throw Error('Offline fixture prohibits server action: ${name}')}`).join('\n'), loader: 'js' };
  });
 }
};

await build({
 stdin: { contents: `import React from 'react';import{createRoot}from'react-dom/client';import{BetaVocabularyWorkspace}from'@/components/teacher/beta/BetaVocabularyWorkspace';import{TeacherSecureShell}from'@/components/teacher/TeacherSecureShell';import VocabularyListsLayout from'@/app/teacher/(secure)/activity-builder/vocabulary-lists/layout';const q=new URLSearchParams(location.search);const workspace=<BetaVocabularyWorkspace ownerId={q.get('owner')||'synthetic-teacher'} activityId={q.get('activity')||undefined} draftId={q.get('draft')||undefined} initialStage={q.get('stage')||undefined} initialVariant={q.get('variant')||undefined} classes={[]}/>;createRoot(document.getElementById('root')).render(q.has('shell')?<TeacherSecureShell userEmail='synthetic@example.test' teacherTier='light' teacherBeta><VocabularyListsLayout>{workspace}</VocabularyListsLayout></TeacherSecureShell>:workspace);`, loader: 'tsx', resolveDir: web },
 bundle: true, write: true, outdir: output, entryNames: 'fixture', splitting: true, format: 'esm', platform: 'browser', jsx: 'automatic', sourcemap: true,
 nodePaths: [path.join(web,'node_modules')], plugins: [boundary], define: { 'process.env.NODE_ENV': '"development"', 'process.env': '{}' }, logLevel: 'warning',
});
// Use the real server publish function with a database double in the browser checks.
// No auth configuration or application environment files are loaded.
await build({entryPoints:[path.join(web,'lib/studio-activities/publish.ts')],outfile:path.join(output,'publisher.cjs'),bundle:true,platform:'node',format:'cjs',logLevel:'warning',external:['@opentelemetry/api'],plugins:[{name:'offline-publisher',setup(b){
 b.onResolve({filter:/^server-only$/},()=>({path:'server-only',namespace:'empty'}));
 b.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:'export {};',loader:'js'}));
 b.onLoad({filter:/[\\/]lib[\\/]actions[\\/].*\.ts$/},async args=>{const source=await fs.readFile(args.path,'utf8');const ast=ts.createSourceFile(args.path,source,ts.ScriptTarget.Latest,true);const names=[];for(const node of ast.statements){if(!node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))continue;if(ts.isFunctionDeclaration(node)&&node.name)names.push(node.name.text);if(ts.isVariableStatement(node))for(const declaration of node.declarationList.declarations)if(ts.isIdentifier(declaration.name))names.push(declaration.name.text);}return{contents:names.map(name=>`export async function ${name}(){throw Error('Offline publisher prohibits server action: ${name}')}`).join('\n'),loader:'js'};});
 b.onResolve({filter:/^@\//},args=>{const base=path.join(web,args.path.slice(2));const resolved=['','.ts','.tsx','.js','/index.ts','/index.tsx'].map(suffix=>base+suffix).find(candidate=>existsSync(candidate)&&!!path.extname(candidate));return resolved?{path:resolved}:undefined;});
}}]});
const postcss = require('postcss');
const tailwind = require('@tailwindcss/postcss');
const css = await postcss([tailwind({ base: web })]).process(await fs.readFile(path.join(web,'app/globals.css'),'utf8'), { from: path.join(web,'app/globals.css') });
const shellCss=await fs.readFile(path.join(output,'fixture.css'),'utf8').catch(()=>'');
await fs.writeFile(path.join(output,'fixture.css'),css.css+'\n'+shellCss);
await fs.writeFile(path.join(output,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline beta flow fixture</title><link rel="stylesheet" href="/fixture.css"><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>');
console.log(JSON.stringify({built:true,output,boundaries:['Next navigation/image/dynamic adapters','server actions blocked; lexicon enrichment returns synthetic document unchanged','assignment delivery replaced with stop message'],real:['guided workspace','save/load HTTP client','compile/refresh service','student renderers','product CSS']}));
