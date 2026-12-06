'use client';
import { useEffect, useRef, useState } from 'react';
import type { DailyCall, DailyParticipant } from '@daily-co/daily-js';

function MediaTrack({ track, muted, label }: { track?: MediaStreamTrack; muted: boolean; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (element) element.srcObject = track ? new MediaStream([track]) : null;
    return () => { if (element) element.srcObject = null; };
  }, [track]);
  return <video ref={ref} autoPlay playsInline muted={muted} aria-label={label} className={label.endsWith('audio') ? 'hidden' : 'max-h-80 w-full rounded-lg bg-slate-900 object-contain'} />;
}
export function BetaLiveMedia({ roomUrl, token, host, onLeave }: {
  roomUrl: string; token: string; host: boolean; onLeave: () => void;
}) {
  const call = useRef<DailyCall | null>(null);
  const [participants, setParticipants] = useState<DailyParticipant[]>([]);
  const [error, setError] = useState('');
  const [audio, setAudio] = useState(true);
  const [video, setVideo] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let disposed = false;
    let instance: DailyCall | undefined;
    void import('@daily-co/daily-js').then(async ({ default: Daily }) => {
      if (disposed) return;
      instance = Daily.createCallObject({ allowMultipleCallInstances: true });
      call.current = instance;
      const sync = () => { if (!disposed && instance) setParticipants(Object.values(instance.participants())); };
      instance.on('participant-joined', sync).on('participant-updated', sync).on('participant-left', sync)
        .on('left-meeting', () => { if (!disposed) { setReady(false); setError('Video disconnected. Use Reconnect to rejoin.'); } })
        .on('error', () => { if (!disposed) setError('Video unavailable. Check your connection and device permissions, then reconnect.'); })
        .on('camera-error', () => { if (!disposed) setError('Camera or microphone unavailable. Check device permissions.'); })
        .on('local-screen-share-stopped', () => { if (!disposed) setSharing(false); });
      await instance.join({ url: roomUrl, token });
      if (!disposed) { setReady(true); sync(); }
    }).catch(() => { if (!disposed) setError('Could not join video. Check camera and microphone permissions, then reconnect.'); });
    return () => { disposed = true; call.current = null; if (instance) void instance.destroy(); };
  }, [roomUrl, token]);
  const control = async (action: () => unknown) => {
    try { await action(); } catch { setError('Could not change your media. Please try again.'); }
  };
  return <section aria-label="Class video and audio" className="space-y-3 rounded-xl border bg-white p-3">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{participants.map(p => <div key={p.session_id}>
      <MediaTrack track={p.tracks.video.persistentTrack} muted label={`${p.user_name} camera`} />
      {!p.local && <MediaTrack track={p.tracks.audio.persistentTrack} muted={false} label={`${p.user_name} audio`} />}
      <p className="text-xs">{p.user_name}{p.local ? ' (you)' : ''}</p>
    </div>)}</div>
    {participants.filter(p => p.screen).map(p => <div key={`${p.session_id}-screen`}>
      <MediaTrack track={p.tracks.screenVideo.persistentTrack} muted label="Teacher screen share" />
      {!p.local && <MediaTrack track={p.tracks.screenAudio.persistentTrack} muted={false} label="Shared screen audio" />}
    </div>)}
    <div className="flex flex-wrap gap-2 text-sm">
      <button disabled={!ready} aria-pressed={audio} onClick={() => void control(() => { call.current?.setLocalAudio(!audio); setAudio(!audio); })}>Microphone {audio ? 'on' : 'off'}</button>
      <button disabled={!ready} aria-pressed={video} onClick={() => void control(() => { call.current?.setLocalVideo(!video); setVideo(!video); })}>Camera {video ? 'on' : 'off'}</button>
      {host && <button disabled={!ready} onClick={() => void control(async () => {
        if (sharing) await call.current?.stopScreenShare(); else await call.current?.startScreenShare(); setSharing(!sharing);
      })}>{sharing ? 'Stop sharing' : 'Share screen'}</button>}
      <button onClick={onLeave}>Leave</button>
    </div>
    {error && <p role="alert" className="text-sm text-amber-900">{error}</p>}
  </section>;
}
