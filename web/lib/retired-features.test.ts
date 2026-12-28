import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { isRetiredFeaturePath } from './retired-features';
import { PILOT_CATALOG } from './pilots/catalog';
import { resolvePostLoginPath } from './auth/post-login-path';

it.each(['/live-game/host?class=fixture', '/secret-roles/old-round', '/teacher/secret-roles/old-round', '/board-game/multiplayer/join/ABC123'])('does not resume a retired feature after sign-in: %s', path => {
  expect(isRetiredFeaturePath(path)).toBe(true);
  expect(resolvePostLoginPath({role:'teacher',next:path})).toBe('/teacher/classes');
  expect(resolvePostLoginPath({role:'student',next:path})).toBe('/primary');
});
it.each(['/teacher/classes','/teacher/virtual-classroom/vcs_FIXTURE','/beta-live/fixture','/teacher/classroom-activities','/board-game','/api/virtual-classroom/vcs_FIXTURE/runtime','/api/virtual-classroom/vcs_FIXTURE/ink','/api/classroom-resources','/teacher/whiteboard/review/old-round'])('preserves supported classroom and historical paths: %s', path => {
  expect(isRetiredFeaturePath(path)).toBe(false);
});
it.each(['app/live-game','app/api/live-game','app/secret-roles','app/api/secret-roles','app/teacher/(secure)/secret-roles','app/board-game/multiplayer','app/api/board-game/live','app/api/virtual-classroom/[sessionId]/runtime/verify','app/api/virtual-classroom/[sessionId]/whiteboard','app/api/virtual-classroom/[sessionId]/secret-roles','app/api/whiteboard/host','app/api/whiteboard/class/[classId]/host'])('removes the actual Next route tree: %s', path => {
  expect(existsSync(new URL('../'+path,import.meta.url))).toBe(false);
});

it('does not advertise retired launchers in the pilot catalog', () => {
  expect(PILOT_CATALOG.filter(entry => entry.href && isRetiredFeaturePath(entry.href))).toEqual([]);
});