import { describe, expect, it } from 'vitest';
import { hasPreviewClassVideo, resolveBetaPreviewMode } from './preview-mode';

describe('Beta preview video replacement', () => {
  const origin = 'https://preview.weknowenglish.online';
  it('defaults the actual preview application to the new Daily renderer', () => {
    expect(resolveBetaPreviewMode({ origin })).toEqual({ study: true, media: 'daily' });
  });
  it('enables the approved Beta room on the canonical production origin', () => {
    const origin = 'https://weknowenglish.online';
    expect(resolveBetaPreviewMode({origin,allowProduction:true})).toEqual({study:true,media:'daily'});
    expect(resolveBetaPreviewMode({origin,allowProduction:true,media:'false'})).toEqual({study:true,media:'prebuilt'});
    expect(resolveBetaPreviewMode({origin,allowProduction:true,study:'false'})).toEqual({study:false,media:'prebuilt'});
    expect(resolveBetaPreviewMode({origin:'https://weknowenglish.online.example.org',allowProduction:true})).toBeNull();
  });
  it('rolls back the video independently of the Study layout', () => {
    expect(resolveBetaPreviewMode({ origin, media: 'false' })).toEqual({ study: true, media: 'prebuilt' });
    expect(resolveBetaPreviewMode({ origin, study: 'false' })).toEqual({ study: false, media: 'prebuilt' });
  });
  it('enables the class video only for class-linked unscheduled preview sessions', () => {
    const extra = { classId: 'synthetic-class', sessionKind: 'extra' };
    expect(hasPreviewClassVideo(resolveBetaPreviewMode({ origin }), extra)).toBe(true);
    expect(hasPreviewClassVideo(resolveBetaPreviewMode({ origin }), { ...extra, sessionKind: 'scheduled' })).toBe(false);
    expect(hasPreviewClassVideo(resolveBetaPreviewMode({ origin }), { ...extra, classId: null })).toBe(false);
    expect(hasPreviewClassVideo(resolveBetaPreviewMode({ origin, media: 'false' }), extra)).toBe(false);
    expect(hasPreviewClassVideo(resolveBetaPreviewMode({ origin: 'https://weknowenglish.online' }), extra)).toBe(false);
  });
  it.each([undefined, 'https://weknowenglish.online', 'https://preview.weknowenglish.online.example.org'])(
    'does not default another origin to the preview renderer (%s)', (other) => {
      expect(resolveBetaPreviewMode({ origin: other })).toBeNull();
    },
  );
});
