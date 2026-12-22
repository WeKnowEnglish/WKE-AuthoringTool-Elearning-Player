import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('keeps Liveblocks out of the transitive beta classroom runtime', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const visited = new Set<string>();
  const forbidden: string[] = [];
  function visit(file: string) {
    if (visited.has(file)) return;
    visited.add(file);
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    function walk(node: ts.Node) {
      let specifier: string | undefined;
      if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly && ts.isStringLiteral(node.moduleSpecifier)) specifier = node.moduleSpecifier.text;
      if (ts.isExportDeclaration(node) && !node.isTypeOnly && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) specifier = node.moduleSpecifier.text;
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) specifier = node.arguments[0].text;
      if (specifier) {
        if (specifier.includes('liveblocks')) forbidden.push(`${file}: ${specifier}`);
        const base = specifier.startsWith('@/') ? path.join(root,specifier.slice(2))
          : specifier.startsWith('.') ? path.resolve(path.dirname(file),specifier) : null;
        if (base) for (const suffix of ['.ts','.tsx','/index.ts','/index.tsx']) {
          if (existsSync(base+suffix)) { visit(base+suffix); break; }
        }
      }
      ts.forEachChild(node,walk);
    }
    walk(source);
  }
  for (const entry of ['components/beta-live/BetaLiveClassroom.tsx','app/teacher/(secure)/beta/live/page.tsx','app/api/beta-live/route.ts','app/login/page.tsx','app/layout.tsx']) visit(path.join(root,entry));
  expect(visited.size).toBeGreaterThan(100);
  expect(forbidden).toEqual([]);
}, 20000);
