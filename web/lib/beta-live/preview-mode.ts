export type BetaPreviewMode = { study: boolean; media: 'daily' | 'prebuilt' } | null;

export function hasPreviewClassVideo(
  mode: BetaPreviewMode,
  session: { classId: string | null; sessionKind: string },
): boolean {
  return mode?.media === 'daily' && Boolean(session.classId) && session.sessionKind === 'extra';
}

export function resolveBetaPreviewMode({ origin, study, media, allowProduction = false }: {
  origin?: string; study?: string; media?: string; allowProduction?: boolean;
}): BetaPreviewMode {
  const canonicalOrigin = origin?.trim().replace(/\/$/, '');
  const enabledOrigin = canonicalOrigin === 'https://preview.weknowenglish.online' ||
    (allowProduction && canonicalOrigin === 'https://weknowenglish.online');
  if (!enabledOrigin) return null;
  const enabled = study !== 'false';
  return { study: enabled, media: enabled && media !== 'false' ? 'daily' : 'prebuilt' };
}
