import ts from "typescript";
import { createHash } from "node:crypto";
import { builtinModules } from "node:module";
import { exclusion } from "./source-scope.mjs";

const hash = text => createHash("sha256").update(text).digest("hex").slice(0, 20);
const norm = path => path.replaceAll("\\", "/");
const packageName = name => name.startsWith("@") ? name.split("/").slice(0, 2).join("/") : name.split("/")[0];
const isFunction = node => ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node) || ts.isMethodDeclaration(node) || ts.isGetAccessor(node) || ts.isSetAccessor(node) || ts.isConstructorDeclaration(node);

function tokens(text) {
  const scan = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.JSX, text);
  const parts = [];
  for (let token = scan.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scan.scan()) parts.push(`${token}:${scan.getTokenText()}`);
  return parts;
}

export function stronglyConnected(graph) {
  let index = 0;
  const stack = [], onStack = new Set(), indices = new Map(), low = new Map(), groups = [];
  function visit(node) {
    indices.set(node, index); low.set(node, index++); stack.push(node); onStack.add(node);
    for (const edge of graph.get(node) || []) {
      if (!graph.has(edge)) continue;
      if (!indices.has(edge)) { visit(edge); low.set(node, Math.min(low.get(node), low.get(edge))); }
      else if (onStack.has(edge)) low.set(node, Math.min(low.get(node), indices.get(edge)));
    }
    if (low.get(node) === indices.get(node)) {
      const group = []; let member;
      do { member = stack.pop(); onStack.delete(member); group.push(member); } while (member !== node);
      if (group.length > 1 || graph.get(node)?.has(node)) groups.push(group.sort());
    }
  }
  for (const node of [...graph.keys()].sort()) if (!indices.has(node)) visit(node);
  return groups.sort((a, b) => a[0].localeCompare(b[0]));
}

/** Pure scanner: inputs are in-memory Git-tracked code, output never contains source text. */
export function analyze(files, policy, manifests = {}) {
  const findings = [], metrics = [], duplicates = new Map(), imports = [], exports = [], candidates = [], inventory = { eligible: [], excluded: {}, unitDefault: [], testsOutsideDefault: [], browser: [], skips: [], typecheckExcluded: [], lintOverrides: [] };
  const sourceMap = new Map(files.map(file => [norm(file.path), file.text]));
  const eligible = new Set([...sourceMap.keys()].filter(path => exclusion(path) === null));
  const clientFiles = new Set(), serverActions = new Set();
  const add = (rule, path, symbol, value = 1, details = {}) => findings.push({ rule, path, symbol, value, ...details });
  function resolve(from, specifier) {
    let base;
    if (specifier.startsWith("@/")) base = `web/${specifier.slice(2)}`;
    else if (specifier.startsWith("@wke/")) base = `packages/${specifier.slice(5).replace(/^(explore-hotspots-(?:play|author))(?:\/|$)/, "$1/src/")}`;
    else if (specifier.startsWith(".")) {
      const parts = from.split("/"); parts.pop();
      for (const part of specifier.split("/")) { if (part === "..") parts.pop(); else if (part !== ".") parts.push(part); }
      base = parts.join("/");
    } else return null;
    base = base.replace(/\/$/, "");
    const stems = [base, base.replace(/\.[cm]?jsx?$/, "")];
    for (const stem of stems) for (const suffix of ["", ".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", "/index.ts", "/index.tsx", "/index.js"]) if (sourceMap.has(stem + suffix)) return stem + suffix;
    return null;
  }
  for (const [path, text] of sourceMap) {
    const excluded = exclusion(path);
    if (excluded) (inventory.excluded[excluded] ||= []).push(path); else inventory.eligible.push(path);
    if (/^web\/lib\/.*\.test\.ts$/.test(path)) inventory.unitDefault.push(path);
    else if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(path)) inventory.testsOutsideDefault.push(path);
    if (/^web\/e2e\/.*\.spec\.[jt]s$/.test(path)) inventory.browser.push(path);
    if (/^web\/(scripts\/|.*\.(?:test|spec)\.[jt]sx?$)/.test(path)) inventory.typecheckExcluded.push(path);
    const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, /x$/.test(path) ? ts.ScriptKind.TSX : /[cm]?js$/.test(path) ? ts.ScriptKind.JS : ts.ScriptKind.TS);
    for (const statement of sf.statements) {
      if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
      if (statement.expression.text === "use client") clientFiles.add(path);
      if (statement.expression.text === "use server") serverActions.add(path);
    }
    const lineOf = node => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
    const fileMetrics = { path, functions: 0, maxComplexity: 0, maxFunctionLines: 0, stateHooks: 0, effectHooks: 0, imports: 0, any: 0, assertions: 0, nonNull: 0, suppressions: 0, exports: 0 };
    // Scanner comment tokens avoid mistaking examples in strings for suppressions.
    const scan = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
    for (let token = scan.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scan.scan()) {
      if (![ts.SyntaxKind.SingleLineCommentTrivia, ts.SyntaxKind.MultiLineCommentTrivia].includes(token)) continue;
      const comment = scan.getTokenText();
      const match = comment.match(/@ts-(ignore|nocheck|expect-error)|eslint-disable(?:-next-line|-line)?\b/);
      if (match && !excluded) {
        fileMetrics.suppressions++;
        const kind = match[0];
        const ruleIds = [...comment.matchAll(/(?:@typescript-eslint\/[\w-]+|[\w-]+\/[\w-]+)/g)].map(m => m[0]).sort();
        add("suppression", path, `${kind}:${ruleIds.join(",") || "all"}`, 1, { line: sf.getLineAndCharacterOfPosition(scan.getTokenPos()).line + 1, severe: kind !== "@ts-expect-error" });
      }
    }
    const functionNames = new Map();
    function visit(node) {
      if (/eslint\.config\.[cm]?js$/.test(path) && ts.isPropertyAssignment(node) && ts.isObjectLiteralExpression(node.parent) && ts.isPropertyAssignment(node.parent.parent) && node.parent.parent.name.getText(sf) === "rules") {
        const rule = ts.isStringLiteralLike(node.name) || ts.isIdentifier(node.name) ? node.name.text : "computed";
        const severity = ts.isArrayLiteralExpression(node.initializer) ? node.initializer.elements[0] : node.initializer;
        const level = severity && (ts.isStringLiteralLike(severity) || ts.isNumericLiteral(severity)) ? severity.text : "dynamic";
        inventory.lintOverrides.push({path,rule,level});
        if (level === "off" || level === "0") add("lint-rule-disabled",path,rule,1,{line:lineOf(node),severe:true});
      }
      if (node.kind === ts.SyntaxKind.AnyKeyword) fileMetrics.any++;
      if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) fileMetrics.assertions++;
      if (!excluded && (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) && (ts.isAsExpression(node.expression) || ts.isTypeAssertionExpression(node.expression))) add("double-assertion",path,"casts",1,{line:lineOf(node),severe:false});
      if (ts.isNonNullExpression(node)) fileMetrics.nonNull++;
      if (node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
        fileMetrics.exports++;
        const names = node.modifiers.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword) ? ["default"] : node.name && ts.isIdentifier(node.name) ? [node.name.text] : ts.isVariableStatement(node) ? node.declarationList.declarations.filter(d => ts.isIdentifier(d.name)).map(d => d.name.text) : [];
        for (const name of names) exports.push({ path, name, line: lineOf(node) });
      }
      let specifier, importKind = "static", bindings = [], typeOnly = false;
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        specifier = node.moduleSpecifier;
        const clause = node.importClause;
        typeOnly = Boolean(clause?.isTypeOnly || (clause?.namedBindings && ts.isNamedImports(clause.namedBindings) && clause.namedBindings.elements.length && clause.namedBindings.elements.every(e=>e.isTypeOnly) && !clause.name));
        if (clause?.name) bindings.push("default");
        if (clause?.namedBindings) bindings = ts.isNamespaceImport(clause.namedBindings) ? ["*"] : [...bindings, ...clause.namedBindings.elements.map(e => e.propertyName?.text || e.name.text)];
        if (ts.isExportDeclaration(node)) {
          bindings = node.exportClause && ts.isNamedExports(node.exportClause) ? node.exportClause.elements.map(e => e.propertyName?.text || e.name.text) : ["*"];
          typeOnly = Boolean(node.isTypeOnly || (node.exportClause && ts.isNamedExports(node.exportClause) && node.exportClause.elements.length && node.exportClause.elements.every(e=>e.isTypeOnly)));
        }
      } else if (ts.isCallExpression(node)) {
        const resolution = ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === "require" && node.expression.name.text === "resolve";
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === "require") || resolution) { specifier = node.arguments[0]; importKind = resolution ? "resolution" : "dynamic"; bindings = ["*"]; }
        const callee = node.expression.getText(sf);
        if (/^(React\.)?use(State|Reducer)$/.test(callee)) fileMetrics.stateHooks++;
        if (/^(React\.)?use(LayoutEffect|Effect)$/.test(callee)) fileMetrics.effectHooks++;
        if (/\b(?:it|test|describe)\.(skipIf|runIf|skip|todo|only|fixme)\b/.test(callee) && /\.(test|spec)\./.test(path)) inventory.skips.push({ path, line: lineOf(node), kind: callee.split(".").slice(-1)[0] });
      }
      if (specifier) {
        fileMetrics.imports++;
        if (ts.isStringLiteralLike(specifier)) imports.push({ from: path, specifier: specifier.text, to: resolve(path, specifier.text), bindings, kind: importKind, typeOnly, line: lineOf(node) });
        else if (!excluded) add("unresolved-dynamic-import", path, "nonliteral", 1, { line: lineOf(node), severe: false });
      }
      if (!excluded && isFunction(node) && node.body) {
        fileMetrics.functions++;
        let complexity = 1;
        const count = child => {
          if (child !== node.body && isFunction(child)) return;
          if (ts.isIfStatement(child) || ts.isForStatement(child) || ts.isForInStatement(child) || ts.isForOfStatement(child) || ts.isWhileStatement(child) || ts.isDoStatement(child) || ts.isCatchClause(child) || ts.isCaseClause(child) || ts.isConditionalExpression(child) || (ts.isBinaryExpression(child) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(child.operatorToken.kind))) complexity++;
          ts.forEachChild(child, count);
        };
        count(node.body);
        const line = lineOf(node), lines = sf.getLineAndCharacterOfPosition(node.end).line + 2 - line;
        const rawName = (node.name && ts.isIdentifier(node.name) ? node.name.text : null) || (ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name) ? node.parent.name.text : ts.isPropertyAssignment(node.parent) && ts.isIdentifier(node.parent.name) ? node.parent.name.text : "anonymous");
        const ordinal = (functionNames.get(rawName) || 0) + 1;
        functionNames.set(rawName, ordinal);
        const name = ordinal === 1 ? rawName : `${rawName}#${ordinal}`;
        fileMetrics.maxComplexity = Math.max(fileMetrics.maxComplexity, complexity);
        fileMetrics.maxFunctionLines = Math.max(fileMetrics.maxFunctionLines, lines);
        if (complexity > policy.thresholds.complexity) add("complexity", path, name, complexity, { line, severe: true });
        if (lines > policy.thresholds.functionLines) add("long-function", path, name, lines, { line, severe: false });
        const bodyTokens = tokens(node.body.getText(sf));
        if (bodyTokens.length >= policy.thresholds.duplicateTokens) {
          const fingerprint = hash(bodyTokens.join("\n"));
          const entries = duplicates.get(fingerprint) || [];
          entries.push({ path, symbol: name, line, tokens: bodyTokens.length }); duplicates.set(fingerprint, entries);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(sf);
    if (!excluded) {
      if (fileMetrics.any) add("explicit-any", path, "any", fileMetrics.any, { severe: false });
      if (fileMetrics.nonNull) add("non-null", path, "assertions", fileMetrics.nonNull, { severe: false });
      const signals = [fileMetrics.maxComplexity > policy.thresholds.complexity, fileMetrics.stateHooks >= 8, fileMetrics.effectHooks >= 4, fileMetrics.imports >= 30, fileMetrics.functions >= 35].filter(Boolean).length;
      if (signals >= policy.thresholds.responsibilitySignals) add("responsibility", path, "mixed-signals", signals, { severe: false, signals: { state: fileMetrics.stateHooks, effects: fileMetrics.effectHooks, imports: fileMetrics.imports, functions: fileMetrics.functions, maxComplexity: fileMetrics.maxComplexity } });
      metrics.push(fileMetrics);
    }
  }
  for (const [fingerprint, occurrences] of duplicates) if (occurrences.length > 1) {
    for (const occurrence of occurrences) add("duplication", occurrence.path, fingerprint, 1, { ...occurrence, symbol: fingerprint, function: occurrence.symbol, severe: true, occurrences: occurrences.map(o => ({ path: o.path, line: o.line })) });
  }
  const graph = new Map([...eligible].map(path => [path, new Set()]));
  const typeGraph = new Map([...eligible].map(path => [path, new Set()]));
  for (const item of imports) {
    if (!eligible.has(item.from)) continue;
    if (item.kind === "resolution") continue;
    if (eligible.has(item.to)) {
      typeGraph.get(item.from).add(item.to);
      if (!item.typeOnly) graph.get(item.from).add(item.to);
    }
    const isClient = clientFiles.has(item.from);
    const serverAction = serverActions.has(item.to);
    for (const boundary of policy.boundaries) {
      if (item.typeOnly) continue;
      if (boundary.from && !item.from.startsWith(boundary.from)) continue;
      if (boundary.clientDirective && (!isClient || serverAction)) continue;
      if (boundary.forbid.some(prefix => item.specifier.includes(prefix) || item.to?.includes(prefix)) || (boundary.clientDirective && builtinModules.includes(item.specifier))) add("boundary", item.from, `${boundary.name}:${item.to || item.specifier}`, 1, { line: item.line, severe: true });
    }
    if (!item.to && /^[.@]/.test(item.specifier) && !/^@[^/]+\//.test(item.specifier) && !/\.(css|json|svg|png|jpg|webp)$/.test(item.specifier)) add("unresolved-import", item.from, hash(item.specifier), 1, { line: item.line, severe: false });
  }
  const cycles = stronglyConnected(graph);
  for (const members of cycles) add("cycle", members[0], hash(members.join("\n")), members.length, { members, severe: true });
  // Next convention exports have implicit consumers; ordinary helpers remain candidates.
  const frameworkNames = new Set(["default","GET","POST","PUT","PATCH","DELETE","HEAD","OPTIONS","runtime","revalidate","dynamic","dynamicParams","fetchCache","preferredRegion","maxDuration","generateStaticParams","generateMetadata","metadata","generateViewport","viewport","generateSitemaps","proxy","config"]);
  for (const item of exports) {
    const frameworkFile = item.path === "web/proxy.ts" || /^web\/app\/(?:.*\/)?(?:page|layout|route|loading|error|not-found|template|default|global-error|sitemap|robots|icon|opengraph-image|twitter-image)\.[jt]sx?$/.test(item.path);
    if (frameworkFile && frameworkNames.has(item.name)) continue;
    if (eligible.has(item.path) && !imports.some(i => i.to === item.path && (i.bindings.includes("*") || i.bindings.includes(item.name)))) candidates.push({ kind: "unused-export", ...item });
  }
  const dependencyCandidates = [], implicitDependencies = [];
  for (const [manifestPath, manifest] of Object.entries(manifests)) {
    for (const name of Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })) {
      if (name.startsWith("@types/") || (name === "@vitest/coverage-v8" && files.some(f=>/vitest.*config\./.test(f.path) && /provider\s*:\s*["']v8["']/.test(f.text)))) {
        implicitDependencies.push({manifest:manifestPath,name,reason:name.startsWith("@types/") ? "Ambient TypeScript declarations; absence of a direct import is not evidence of non-use." : "Vitest loads its configured V8 coverage provider implicitly."});
        continue;
      }
      const used = imports.some(i => packageName(i.specifier) === name) || Object.values(manifest.scripts || {}).some(script => script.includes(name) || script.includes(name.split("/").at(-1)));
      if (!used) dependencyCandidates.push({ manifest: manifestPath, name, kind: "unused-dependency-candidate" });
    }
  }
  const grouped = new Map();
  for (const finding of findings) {
    const key = `${finding.rule}|${finding.path}|${finding.symbol}`;
    const previous = grouped.get(key);
    if (previous) previous.value += finding.value;
    else grouped.set(key, { ...finding, key });
  }
  return { inventory, metrics, findings: [...grouped.values()].sort((a, b) => a.key.localeCompare(b.key)), cycles, cyclesIncludingTypes: stronglyConnected(typeGraph), unusedExportCandidates: candidates, dependencyCandidates, implicitDependencies, imports: { total: imports.length, resolved: imports.filter(i => i.to).length }, sourceDigest: hash(files.filter(f => eligible.has(f.path)).sort((a,b) => a.path.localeCompare(b.path)).map(f => `${f.path}\0${hash(f.text)}`).join("\n")) };
}

export function compare(current, baseline, { changedPaths, requireCoverage = false } = {}) {
  if (baseline.schemaVersion !== 1 || !Array.isArray(baseline.findings)) throw new Error("Unsupported or missing quality baseline");
  const previous = new Map(baseline.findings.map(f => [f.key, f]));
  const regressions = current.findings.filter(f => (!changedPaths || changedPaths.has(f.path) || f.members?.some(p => changedPaths.has(p))) && f.severe && f.value > (previous.get(f.key)?.value || 0)).map(f => ({ kind: "finding", key: f.key, before: previous.get(f.key)?.value || 0, after: f.value }));
  const coverage = current.coverage, old = baseline.coverage;
  if (requireCoverage && (!coverage?.total || !old?.total)) regressions.push({ kind: "coverage-missing" });
  if (coverage?.total && old?.total) {
    for (const [area, data] of Object.entries({ TOTAL: old.total, ...old.areas })) for (const metric of ["statements", "branches", "functions", "lines"]) {
      if (area !== "TOTAL" && !coverage.areas?.[area] && !current.inventory.eligible.some(p=>p===area || p.startsWith(`${area}/`))) continue;
      const before = data[metric]?.pct, after = (area === "TOTAL" ? coverage.total : coverage.areas?.[area])?.[metric]?.pct;
      if (typeof before === "number" && (typeof after !== "number" || after + 0.01 < before)) regressions.push({ kind: "coverage", area, metric, before, after: after ?? null });
    }
    for (const [path, data] of Object.entries(old.files || {})) {
      if (changedPaths && !changedPaths.has(path)) continue;
      if (!(path in (coverage.files || {}))) {
        if (current.inventory.eligible.includes(path)) regressions.push({ kind: "coverage-file-missing", path });
        continue;
      }
      for (const metric of ["statements", "branches", "functions", "lines"]) {
        const before = data[metric]?.pct, after = coverage.files[path]?.[metric]?.pct;
        if (typeof before === "number" && typeof after === "number" && after + 0.01 < before) regressions.push({ kind: "coverage-file", path, metric, before, after });
      }
    }
  }
  return regressions;
}
