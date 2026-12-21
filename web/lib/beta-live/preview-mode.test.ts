import { describe, expect, it } from 'vitest';
import { resolveBetaPreviewMode } from './preview-mode';

describe('Beta preview video replacement', () => {
  const origin = 'https://preview.weknowenglish.online';
  it('defaults the actual preview application to the new Daily renderer', () => {
    expect(resolveBetaPreviewMode({ origin })).toEqual({ study: true, media: 'daily' });
  });
  it('rolls back the video independently of the Study layout', () => {
    expect(resolveBetaPreviewMode({ origin, media: 'false' })).toEqual({ study: true, media: 'prebuilt' });
    expect(resolveBetaPreviewMode({ origin, study: 'false' })).toEqual({ study: false, media: 'prebuilt' });
  });
  it.each([undefined, 'https://weknowenglish.online', 'https://preview.weknowenglish.online.example.org'])(
    'does not default another origin to the preview renderer (%s)', (other) => {
      expect(resolveBetaPreviewMode({ origin: other })).toBeNull();
    },
  );
});
