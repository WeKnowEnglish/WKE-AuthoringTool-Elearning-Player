export type BetaPreviewMode = { study: boolean; media: 'daily' | 'prebuilt' } | null;

export function resolveBetaPreviewMode({ origin, study, media }: {
  origin?: string; study?: string; media?: string;
}): BetaPreviewMode {
  if (origin?.trim().replace(/\/$/, '') !== 'https://preview.weknowenglish.online') return null;
  const enabled = study !== 'false';
  return { study: enabled, media: enabled && media !== 'false' ? 'daily' : 'prebuilt' };
}
