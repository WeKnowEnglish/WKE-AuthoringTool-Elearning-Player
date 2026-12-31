// Local component acceptance surface. All HTTP/SSE, identity, persistence and
// Daily media are synthetic. Real routes/RLS are tested separately by Vitest.
// No environment files, credentials, devices or remote connections are used.
import { build, stop } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const trialMode=process.argv.includes('--trial');
const web = path.resolve(import.meta.dirname, '..');
const out = path.resolve(web, trialMode?'../output/trial-classroom-local':'../output/native-classroom-local');
await fs.mkdir(out, { recursive: true });
const entry = path.join(out, 'entry.tsx');
await fs.writeFile(entry, `
import React from 'react';import {createRoot} from 'react-dom/client';
import {TrialJourney} from '@/components/trial-classroom/TrialJourney';
import {TrialAdmin} from '@/components/trial-classroom/TrialAdmin';
import {VirtualClassroomSessionGate} from '@/components/virtual-classroom/VirtualClassroomSessionView';
import {VirtualClassroomJoinClient} from '@/components/virtual-classroom/VirtualClassroomJoinClient';
import {VirtualClassroomHostClient} from '@/components/virtual-classroom/VirtualClassroomHostClient';
createRoot(document.getElementById('root')).render(${trialMode}? (location.pathname.startsWith('/teacher/')?<TrialAdmin/>:<TrialJourney sessionId='vcs_trial_11111111111111111111111111111111'/>):location.pathname.endsWith('/join')?<VirtualClassroomJoinClient/>:location.pathname.endsWith('/host')?<VirtualClassroomHostClient/>:<VirtualClassroomSessionGate/>);
`);
const synthetic = {
  dynamic: `import React,{lazy,Suspense} from 'react';export default function dynamic(load){const View=lazy(()=>load().then(m=>({default:m.default||m})));return p=><Suspense fallback={<p>Opening…</p>}><View {...p}/></Suspense>}`,
  navigation: `const router={push:href=>location.assign(href),replace:href=>location.replace(href),refresh:()=>location.reload()};export const useRouter=()=>router;export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);`,
  link: `import React from 'react';export default function Link({children,prefetch,scroll,...p}){return <a {...p}>{children}</a>}`,
  image: `import React from 'react';export default function Image({fill,priority,unoptimized,loader,...p}){return <img {...p}/>} `,
  diagnostics: `export const diagnosticFetch=(...args)=>fetch(...args);export const recordAppDiagnostic=()=>{};export const startAppDiagnosticSpan=()=>()=>{};export const clearCollabDiagnosticEvents=()=>{};export const collabDiagnosticPanelEnabled=()=>false;export const collabDiagnosticsEnabled=()=>false;export const readCollabDiagnosticEvents=()=>[];export const recordCollabDiagnostic=()=>{};export const subscribeToCollabDiagnostics=()=>()=>{};`,
  supabase: `export function createClient(){return {channel(){let source,state={};const handlers=new Map();const c={on(kind,filter,fn){handlers.set(filter.event,fn);return c},subscribe(fn){source=new EventSource('/__events');source.onopen=()=>fn('SUBSCRIBED');source.onerror=()=>fn('CLOSED');source.onmessage=e=>{const item=JSON.parse(e.data);if(item.event==='sync')state=item.payload;handlers.get(item.event)?.({payload:item.payload})};return c},presenceState:()=>state,track:payload=>fetch('/__presence',{method:'POST',body:JSON.stringify(payload)}),stop(){source?.close()}};return c},removeChannel(c){c.stop()}}}`,
};
const plugin = { name: 'local-only-services', setup(b) {
  for (const [pattern, name] of [
    [/^next\/dynamic$/, 'dynamic'], [/^next\/navigation$/, 'navigation'], [/^next\/link$/, 'link'], [/^next\/image$/, 'image'],
    [/^@\/lib\/(app-diagnostics|collab-diagnostics)\/client$/, 'diagnostics'], [/^@\/lib\/supabase\/client$/, 'supabase'],
  ]) b.onResolve({ filter: pattern }, () => ({ path: name, namespace: 'synthetic' }));
  b.onResolve({ filter: /^@daily-co\/daily-js$/ }, () => ({ path: path.join(web, 'scripts/fixtures/native-classroom-daily.mjs') }));
  b.onLoad({ filter: /.*/, namespace: 'synthetic' }, ({ path: name }) => ({ loader: 'jsx', contents: synthetic[name], resolveDir: web }));
  b.onLoad({ filter: /[\\/]lib[\\/]actions[\\/].*\.ts$/ }, async ({ path: file }) => {
    const source = ts.createSourceFile(file, await fs.readFile(file, 'utf8'), ts.ScriptTarget.Latest, true), names = [];
    for (const node of source.statements) if (node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (ts.isFunctionDeclaration(node) && node.name) names.push(node.name.text);
      if (ts.isVariableStatement(node)) for (const d of node.declarationList.declarations) if (ts.isIdentifier(d.name)) names.push(d.name.text);
    }
    return { loader: 'js', contents: names.map(name => `export const ${name}=async()=>({ok:false,error:'Server action outside local fixture'});`).join('\n') };
  });
}};
await build({ entryPoints: [entry], outdir: out, entryNames: 'fixture', bundle: true, format: 'esm', jsx: 'automatic',
  nodePaths: [path.join(web, 'node_modules')], tsconfig: path.join(web, 'tsconfig.json'),
  define: { 'process.env.NODE_ENV': '"development"' }, loader: { '.woff2': 'empty', '.png': 'dataurl', '.mp3': 'empty' }, plugins: [plugin], logLevel: 'warning' });
const css = await postcss([tailwind({ base: web })]).process(await fs.readFile(path.join(web, 'app/globals.css'), 'utf8'), { from: path.join(out, 'utilities.css') });
await fs.writeFile(path.join(out, 'utilities.css'), css.css);
await fs.writeFile(path.join(out, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script>window.process={env:{NODE_ENV:'development'}};</script><script type="module" src="/fixture.js"></script></body></html>`);
// Bundle only pure exports. Service entry points throw if accidentally invoked.
await build({ entryPoints: [path.join(web, 'lib/virtual-classroom/server/runtime-snapshot.ts'), path.join(web, 'lib/virtual-classroom/ink.ts'), path.join(web, 'lib/classroom-resources/crdt.ts')],
  outdir: path.join(out, 'contracts'), bundle: true, external: ['yjs'], platform: 'node', format: 'cjs', tsconfig: path.join(web, 'tsconfig.json'),
  plugins: [{ name: 'no-service-access', setup(b) {
    b.onResolve({ filter: /^server-only$|^@\/lib\/supabase\/service-role-client$|^@\/lib\/classroom-realtime\/server\/broadcast$/ }, () => ({ path: 'blocked', namespace: 'blocked' }));
    b.onLoad({ filter: /.*/, namespace: 'blocked' }, () => ({ contents: 'export const createServiceRoleSupabase=()=>{throw Error("No service access in fixture")};export const broadcastClassroomRuntimeUpdate=()=>{throw Error("No hosted broadcast in fixture")};' }));
  }}], logLevel: 'warning' });
const contracts = require(path.join(out, 'contracts/virtual-classroom/server/runtime-snapshot.js'));
const { createClassroomInk, applyInkCommand, inkCommand } = require(path.join(out, 'contracts/virtual-classroom/ink.js'));
const { createResourceDocument, mergeResource, savedDeckSlides } = require(path.join(out, 'contracts/classroom-resources/crdt.js'));
const Y = require('yjs');
stop();
const sessionId = trialMode?'vcs_trial_11111111111111111111111111111111':'vcs_LOCAL1', teacher = 'teacher';
const trialFixture=trialMode?(await import('./fixtures/trial-classroom-local.mjs')).createTrialLocalFixture(sessionId):null;
const activity = { id: 'local-true-false', title: 'Animal facts', format: 'true_false', playPath: '/local-activity' };
const activityPack = { version: 1, kind: 'lessonplayer-games-pack', format: 'true_false', quiz_group_id: 'local', quiz_group_title: 'Animal facts', activity_name: 'Animal facts',
  screens: [{ type: 'interaction', subtype: 'true_false', statement: 'A cat is an animal.', correct: true }] };
let snapshot, ink, binding, resources, attendance, standalone;
const clients = new Map();
function reset() {
  snapshot = contracts.createInitialClassroomRuntimeSnapshot({ sessionId, actorUserId: teacher });
  ink = createClassroomInk(false); binding = { resource_id: null, slide_index: 0, slide_id: null, revision: 0 };
  resources = new Map(); attendance = new Map();
  standalone = false;
}
reset();
function broadcast(event, payload) { for (const response of clients.values()) response.write(`data: ${JSON.stringify({ event, payload })}\n\n`); }
function presence() { broadcast('sync', Object.fromEntries([...attendance].filter(([, a]) => a.active).map(([id, a]) => [id, [a.presence]]).filter(([, rows]) => rows[0]))); }
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const identity = req.headers.cookie?.match(/fixture_id=([a-z0-9-]+)/)?.[1] || 'signed-out';
  const host = identity === teacher;
  const send = (value, status = 200) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(value)); };
  if (url.pathname === '/__events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); res.write(': local synthetic channel\n\n');
    clients.set(res, res); presence(); req.on('close', () => clients.delete(res)); return;
  }
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__')) {
    let raw = ''; for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    if(trialMode && url.pathname==='/__shutdown') {
      send({ok:true});
      setTimeout(()=>{server.closeAllConnections();server.close();process.exit(0);},50);
      return;
    }
    if (url.pathname === '/__reset') { reset();trialFixture?.reset(); return send({ ok: true }); }
    if (url.pathname === '/__state') return send({ snapshot, ink, binding, attendance: [...attendance] });
    if(trialFixture && await trialFixture.handle({req,res,url,body,identity,host,send,snapshot,setSnapshot:value=>{snapshot=value;}}))return;
    if (identity === 'signed-out' || identity === 'outsider') return send({ error: 'Synthetic admission denied' }, identity === 'signed-out' ? 401 : 403);
    if (url.pathname === '/__presence') {
      attendance.set(identity, { ...attendance.get(identity), presence: body, active: true }); presence(); return send({ ok: true });
    }
    if (snapshot.status === 'ended') return send({ error: 'Session ended' }, 410);
    if (url.pathname.endsWith('/host') && host) standalone = true;
    const context = { sessionId, joinCode: 'LOCAL1', roomId: 'local-native-room', classId: standalone ? null : 'local-class', standaloneNativeRealtime: standalone, classLinkedNativeRealtime: !standalone, role: host ? 'host' : 'member', userId: identity, displayName: host ? 'Synthetic Teacher' : identity, landing: 'live' };
    if (url.pathname.endsWith('/restore') || url.pathname.endsWith('/join')) return send(context);
    if (url.pathname.endsWith('/host')) return host ? send(context) : send({ error: 'Teacher only' }, 403);
    if (url.pathname.endsWith('/runtime')) return send({ nativeShellReady: true, snapshot });
    if (url.pathname.endsWith('/daily/token')) return send({ token: 'local-only', roomUrl: 'http://127.0.0.1', customMedia: { teacherId: teacher, recording: false, transcribing: false } });
    if (url.pathname.endsWith('/attendance')) {
      if (req.method === 'POST') { attendance.set(identity, { ...attendance.get(identity), active: body.event !== 'leave' }); presence(); return send({ ok: true }); }
      return send({ presentVideo: 0, presentLobby: [...attendance.values()].filter(a => a.active).length, rosterTotal: 2, participants: [] });
    }
    if (url.pathname.endsWith('/lesson')) return send({ lesson: null });
    if (url.pathname === '/api/studio/activities') return send({ activities: [activity] });
    if (url.pathname.endsWith('/learn-activity/pack')) return send({ pack: activityPack, format: activity.format, title: activity.title });
    if (url.pathname.endsWith('/ink')) {
      if (req.method === 'POST') {
        const parsed = inkCommand.safeParse(body); const next = parsed.success && applyInkCommand(ink, host ? 'host' : 'member', parsed.data);
        if (!next) return send({ error: 'Drawing denied' }, 403);
        if (next !== ink) { ink = next; snapshot = { ...snapshot, ink, learnStudentPensEnabled: ink.studentPens, stateVersion: snapshot.stateVersion + 1 }; }
      }
      return send({ ink, version: snapshot.stateVersion });
    }
    if (url.pathname.endsWith('/tools')) {
      if (!host && body.type !== 'SET_OWN_STATUS') return send({ error: 'Teacher only' }, 403);
      const result = contracts.projectClassroomRuntimeCommand({ current: snapshot, command: body, actorUserId: identity, activeStudentIds: [...attendance].filter(([id, a]) => id !== teacher && a.active).map(([id]) => id) });
      if (!result) return send({ error: 'Unsupported command' }, 400);
      snapshot = { ...result.snapshot, stateVersion: snapshot.stateVersion + 1 };
      broadcast('runtime:patch', { type: 'runtime:patch', sessionId, stateVersion: snapshot.stateVersion, patch: result.patch }); return send({ ok: true });
    }
    if (body.type === 'END_SESSION') {
      if (!host) return send({ error: 'Teacher only' }, 403);
      snapshot = { ...snapshot, status: 'ended', stateVersion: snapshot.stateVersion + 1 };
      broadcast('classroom:ended', { sessionId, stateVersion: snapshot.stateVersion }); return send({ ok: true });
    }
    if (url.pathname === '/api/classroom-resources') {
      if (body.action === 'room') return send({ room: binding });
      if (body.action === 'list') return send({ resources: [...resources.values()] });
      if (body.action === 'create') {
        if (!host) return send({ error: 'Teacher only' }, 403);
        const doc = createResourceDocument(body.kind), id = crypto.randomUUID();
        const resource = { id, kind: body.kind, title: body.title, state: Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64'), revision: 0 }; doc.destroy(); resources.set(id, resource); return send({ resource });
      }
      const resource = resources.get(body.id);
      if (['select', 'slide'].includes(body.action)) {
        if (!host) return send({ error: 'Teacher only' }, 403);
        if (body.revision !== binding.revision) return send({ error: 'Retry selection' }, 409);
        const slides = resource?.kind === 'presentation' ? savedDeckSlides(resource.state) : [];
        const index = body.action === 'slide' ? body.index : 0;
        binding = { resource_id: body.id, slide_index: index, slide_id: slides[index]?.id ?? null, slide_content_revision: resource?.revision ?? 0, revision: binding.revision + 1 }; return send({ room: binding });
      }
      if (!resource) return send({ error: 'Resource unavailable' }, 404);
      if (body.action === 'update') {
        if (!host && resource.kind !== 'document') return send({ error: 'Teacher only' }, 403);
        resource.state = mergeResource(resource.state, body.update, resource.kind); resource.revision++;
      }
      return send({ resource, editable: host || resource.kind === 'document' });
    }
    return send({ ok: true });
  }
  const filename = ['/fixture.js', '/fixture.css', '/utilities.css'].includes(url.pathname) ? url.pathname.slice(1) : 'index.html';
  res.setHeader('content-type', filename.endsWith('.js') ? 'text/javascript' : filename.endsWith('.css') ? 'text/css' : 'text/html');
  res.setHeader('Content-Security-Policy', "connect-src 'self'; frame-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:");
  try { res.end(await fs.readFile(path.join(out, filename))); } catch { res.statusCode = 404; res.end(); }
});
server.listen(Number(process.env.PORT || 4337), '127.0.0.1', () => console.log('Native local fixture ready on http://127.0.0.1:' + (process.env.PORT || 4337)));
