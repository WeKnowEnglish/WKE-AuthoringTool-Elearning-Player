/**
 * Where the pilot players fetch an `?inbox=<id>` preview pack.
 * Teacher same-origin preview route works in production; the dev Studio inbox
 * route is only tried outside production (it returns 403 in production).
 */
export function inboxPackEndpoints(inboxId: string, isProduction: boolean): string[] {
  const id = encodeURIComponent(inboxId);
  const endpoints = [`/api/teacher/pack-preview/${id}`];
  if (!isProduction) endpoints.push(`/api/dev/studio-pack-inbox/${id}`);
  return endpoints;
}

/** Teacher may read a preview entry only when they created it. */
export function canReadPackPreview(
  entry: { ownerId?: string | null } | null,
  userId: string,
): boolean {
  return Boolean(entry && entry.ownerId && entry.ownerId === userId);
}
