'use client';

import { useEffect, useRef, useState } from 'react';
import type { DailyCall, DailyThemeConfig } from '@daily-co/daily-js';

/** Full classroom's Daily Prebuilt surface, using the existing beta admission. */
export function BetaLiveMedia({ roomUrl, token, theme, onReconnect }: {
  roomUrl: string; token: string; theme: DailyThemeConfig; onReconnect: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const call = useRef<DailyCall | null>(null);
  const themeRef = useRef(theme);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    themeRef.current = theme;
    if (call.current) void call.current.setTheme(theme).catch(() => {});
  }, [theme]);

  useEffect(() => {
    let disposed = false;
    let instance: DailyCall | undefined;
    void import('@daily-co/daily-js').then(async ({ default: Daily }) => {
      if (disposed || !container.current) return;
      instance = Daily.createFrame(container.current, {
        iframeStyle: { width: '100%', height: '100%', border: '0', borderRadius: '0' },
        showLeaveButton: false, showFullscreenButton: false, theme: themeRef.current,
      });
      call.current = instance;
      instance.iframe()?.setAttribute('title', 'Classroom video');
      instance.on('joined-meeting', () => { if (!disposed) { setReady(true); setError(''); } })
        .on('left-meeting', () => { if (!disposed) { setReady(false); setError('Video disconnected. Reconnect to rejoin.'); } })
        .on('error', () => { if (!disposed) setError('Video unavailable. Check your connection, then reconnect.'); })
        .on('camera-error', () => { if (!disposed) setError('Check your camera and microphone permissions in the video panel.'); });
      await instance.join({ url: roomUrl, token });
    }).catch(() => { if (!disposed) setError('Could not connect video. Check device permissions, then reconnect.'); });
    return () => {
      disposed = true;
      call.current = null;
      if (instance) void instance.destroy().catch(() => {});
    };
    // Resizing between Meeting and Learn keeps this call and token mounted.
  }, [roomUrl, token]);

  return <section aria-label="Class video and audio" data-media-phase={ready ? 'joined' : 'connecting'} className="flex min-h-0 flex-1 flex-col">
    <div ref={container} className="relative min-h-0 w-full flex-1 overflow-hidden" />
    {error ? <div className="shrink-0 border-t border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
      <p role="alert">{error}</p>
      <button type="button" className="mt-2 min-h-10 rounded-lg border border-amber-400 bg-white px-3 font-bold" onClick={onReconnect}>Reconnect video</button>
    </div> : null}
  </section>;
}
