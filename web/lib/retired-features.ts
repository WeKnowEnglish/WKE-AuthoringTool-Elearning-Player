/** Reject obsolete bookmarks and sign-in next paths without creating replacement rooms. */
export function isRetiredFeaturePath(input: string): boolean {
  const path = input.split(/[?#]/, 1)[0] ?? '';
  return /^\/(?:live-game|api\/live-game|secret-roles|api\/secret-roles|teacher\/secret-roles|board-game\/multiplayer|api\/board-game\/live|pilots\/bug-market)(?:\/|$)/.test(path)
    || /^\/api\/virtual-classroom\/[^/]+\/(?:secret-roles|whiteboard|runtime\/verify)\/?$/.test(path)
    || /^\/api\/whiteboard\/(?:host|class\/[^/]+\/host|[^/]+\/duplicate)\/?$/.test(path)
    || path === '/pilots/whiteboard';
}
