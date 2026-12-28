"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Camera, CameraOff, Mic, MicOff, MonitorUp, Settings2, Square, Volume2, PenLine, Pencil, LogOut,
} from "lucide-react";
import type { DailyCall, DailyMediaDeviceInfo, DailyParticipant, DailyTrackState } from "@daily-co/daily-js";
import { rouletteFrame, type BetaRoulette } from "@/lib/beta-live/quick-tools";
import { ClassroomInkCanvas } from "@/components/virtual-classroom/ClassroomInkCanvas";
import { useClassroomInk } from "@/lib/virtual-classroom/client/use-classroom-ink";
import { useClassroomTeaching, TeacherWritingControls } from '../ClassroomTeachingContext';
import { FloatingClassVideo } from "@/components/virtual-classroom/daily/FloatingClassVideo";
import styles from "./ClassroomDailyMedia.module.css";

const desktopTeacher = "(min-width: 1100px) and (min-height: 550px)";
const deviceKinds = [
  ["audioinput", "Microphone", "mic"],
  ["videoinput", "Camera", "camera"],
  ["audiooutput", "Speaker", "speaker"],
] as const;

function playable(state: DailyTrackState | undefined) {
  return state?.state === "playable" ? state.persistentTrack ?? state.track : undefined;
}

function MediaTrack({ track, audio, label, onRatio }: {
  track: MediaStreamTrack; audio?: boolean; label: string; onRatio?: (ratio: number) => void;
}) {
  const ref = useRef<HTMLMediaElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.srcObject = new MediaStream([track]);
    let current = true;
    void element.play().then(
      () => { if (current) setBlocked(false); },
      () => { if (current) setBlocked(true); },
    );
    return () => {
      current = false;
      element.srcObject = null;
    };
  }, [track]);
  const measureVideo = (event: React.SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth, videoHeight } = event.currentTarget;
    if (videoWidth && videoHeight) onRatio?.(videoWidth / videoHeight);
  };
  return <>
    {audio
      ? <audio autoPlay ref={ref as React.Ref<HTMLAudioElement>} />
      : <video autoPlay playsInline muted ref={ref as React.Ref<HTMLVideoElement>} aria-label={label} onLoadedMetadata={measureVideo} onResize={measureVideo} />}
    {blocked ? <button type="button" className={styles.icon} title={`Play ${label}`}
      aria-label={`Play ${label}`} onClick={() => void ref.current?.play().then(() => setBlocked(false)).catch(() => {})}>
      <Volume2 aria-hidden="true" size={18} />
    </button> : null}
  </>;
}

function Tile({ participant, name, speaking, highlight, children }: { participant: DailyParticipant | null; name: string; speaking?: boolean; highlight?: "spin" | "winner"; children?: ReactNode }) {
  const video = playable(participant?.tracks.video);
  return <div className={styles.tile} data-camera-tile data-self={participant?.local || undefined} data-speaking={speaking || undefined} data-picker={highlight}>
    {video ? <MediaTrack track={video} label={`${name} camera`} /> : <div className={styles.avatar} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </div>}
    <span className={styles.name}>
      {name}
      {participant?.tracks.audio.state !== "playable" ? <MicOff size={13} aria-label="Mic off" /> : null}
    </span>
    {children}
  </div>;
}

function IconControl({ label, onClick, active, disabled, children }: {
  label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: ReactNode;
}) {
  const caption = label === 'Mute microphone' || label === 'Turn microphone on' ? 'Mic'
    : label === 'Turn camera on' || label === 'Turn camera off' ? 'Camera'
    : label === 'Share screen' ? 'Share' : label === 'Stop sharing' ? 'Stop share' : label;
  return <button type="button" className={styles.icon} aria-label={label} aria-pressed={active} disabled={disabled} title={label} onClick={onClick}>
    {children}<span className={styles.controlLabel}>{caption}</span>
  </button>;
}

type Connection =
  | { roomUrl: string; token: string; onReconnect: () => void; managed?: undefined }
  | { roomUrl?: undefined; token?: undefined; onReconnect?: undefined;
      managed: { call: DailyCall | null; joined: boolean; reconnecting: boolean } };

export type ClassroomDailyMediaProps = Connection & {
  host: boolean; teacherId: string; study: boolean; dock: HTMLDivElement | null;
  className?: string;
  trayHeader?: ReactNode;
  roomActions?: (close: () => void) => ReactNode;
  activeMediaControls?: ReactNode;
  inkSessionId?: string;
  sharedInkController?: Pick<ReturnType<typeof useClassroomInk>, 'ink' | 'send' | 'error'>;
  onCall?: (call: DailyCall | null) => void;
  onShareFocus?: (focused: boolean) => void;
  onLeave?: () => void;
  roulette?: BetaRoulette | null; clockOffset?: number;
  timer?: ReactNode; headerClock?: HTMLDivElement | null;
  onPickerRoster?: (ids: string[]) => void;
  onPickerSound?: (landed: boolean) => void;
};

export function ClassroomDailyMedia({ roomUrl, token, onReconnect, host, teacherId, study, dock, className, roulette, clockOffset = 0, timer, headerClock, onPickerRoster, onPickerSound, managed, inkSessionId, sharedInkController, onCall, onShareFocus, onLeave, trayHeader, roomActions, activeMediaControls }: ClassroomDailyMediaProps) {
  const roomTeaching = useClassroomTeaching();
  const teaching = roomTeaching?.available ? roomTeaching : null;
  const call = useRef<DailyCall | null>(null);
  const [joined, setReady] = useState(false);
  const [reconnecting, setRecovering] = useState(false);
  const [problem, setProblem] = useState("");
  const [participants, setParticipants] = useState<DailyParticipant[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState("");
  const [deviceChoiceMade, setDeviceChoiceMade] = useState(false);
  const [deviceMenu, setDeviceMenu] = useState(false);
  const [controlPosition, setControlPosition] = useState<{left: number; top: number} | null>(null);
  const controlButton = useRef<HTMLButtonElement>(null);
  const controlPanel = useRef<HTMLDivElement>(null);
  const compact = Boolean(trayHeader);
  const [devices, setDevices] = useState<DailyMediaDeviceInfo[]>([]);
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [sharing, setSharing] = useState(false);
  const [drawOnScreen, setDrawOnScreen] = useState(false);
  const [shareRatio, setShareRatio] = useState<number | null>(null);
  const screenGeneration = useRef<string | null>(null);
  const [desktop, setDesktop] = useState(false);
  const [frame, setFrame] = useState<ReturnType<typeof rouletteFrame>>(null);
  const lastSound = useRef({ roll: 0, step: -1 });
  useEffect(() => { setControlPosition(null); }, [study]);
  useEffect(() => {
    if (!controlPosition) return;
    controlPanel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const close = () => { setControlPosition(null); controlButton.current?.focus(); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !controlPanel.current?.contains(event.target) && !controlButton.current?.contains(event.target)) setControlPosition(null);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('resize', close);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', close);
      document.removeEventListener('pointerdown', outside);
    };
  }, [controlPosition]);

  const managedCall = managed?.call;
  const ready = managed?.joined ?? joined;
  const recovering = managed?.reconnecting ?? reconnecting;

  useEffect(() => {
    if (!roulette) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const update = () => {
      const next = rouletteFrame(roulette, Date.now() + clockOffset);
      setFrame((previous) => previous?.step === next?.step && previous?.userId === next?.userId ? previous : next);
      if (next && (lastSound.current.roll !== roulette.startsAt || lastSound.current.step !== next.step)) {
        const heardThisRoll = lastSound.current.roll === roulette.startsAt;
        if ((!reducedMotion && !next.done) || (next.done && heardThisRoll)) onPickerSound?.(next.done);
        lastSound.current = { roll: roulette.startsAt, step: next.step };
      }
      if (Date.now() + clockOffset >= roulette.endsAt + 1800) window.clearInterval(interval);
    };
    const interval = window.setInterval(update, 45);
    return () => window.clearInterval(interval);
  }, [roulette, clockOffset, onPickerSound]);

  useEffect(() => {
    const query = window.matchMedia(desktopTeacher);
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!managedCall) return;
    call.current = managedCall;
    const sync = () => {
      const roster = Object.values(managedCall.participants());
      setParticipants(roster);
      setSharing(roster.some((participant) => participant.local && participant.screen));
    };
    const startSharing = () => setSharing(true);
    const endSharing = () => setSharing(false);
    const showDeviceError = () => setProblem("Check camera and microphone permissions or choose another device.");
    managedCall.on("participant-joined", sync).on("participant-updated", sync)
      .on("participant-left", sync).on("track-started", sync).on("track-stopped", sync)
      .on("local-screen-share-started", startSharing).on("local-screen-share-stopped", endSharing)
      .on("camera-error", showDeviceError);
    sync();
    return () => {
      call.current = null;
      if (managedCall.isDestroyed()) return;
      managedCall.off("participant-joined", sync).off("participant-updated", sync)
        .off("participant-left", sync).off("track-started", sync).off("track-stopped", sync)
        .off("local-screen-share-started", startSharing).off("local-screen-share-stopped", endSharing)
        .off("camera-error", showDeviceError);
    };
  }, [managedCall]);

  useEffect(() => {
    if (!roomUrl || !token) return;
    let disposed = false;
    let instance: DailyCall | undefined;
    const sync = () => {
      if (!disposed && instance) setParticipants(Object.values(instance.participants()));
    };
    void import("@daily-co/daily-js").then(async ({ default: Daily }) => {
      if (disposed) return;
      instance = Daily.createCallObject({ startAudioOff: true, startVideoOff: !onCall });
      call.current = instance;
      instance
        .on("joined-meeting", () => {
          if (disposed) return;
          sync();
          setReady(true);
          setRecovering(false);
          onCall?.(instance ?? null);
        })
        .on("left-meeting", () => {
          if (disposed) return;
          setReady(false);
          setRecovering(false);
          setParticipants([]);
          setSharing(false);
          onCall?.(null);
          setProblem("Call disconnected. Reconnect to rejoin.");
        })
        .on("participant-joined", sync)
        .on("participant-updated", sync)
        .on("participant-left", sync)
        .on("track-started", sync)
        .on("track-stopped", sync)
        .on("local-screen-share-started", () => { if (!disposed) setSharing(true); })
        .on("local-screen-share-stopped", () => { if (!disposed) setSharing(false); })
        .on("active-speaker-change", ({ activeSpeaker }) => { if (!disposed) setActiveSpeaker(activeSpeaker.peerId); })
        .on("network-connection", ({ event }) => {
          if (disposed) return;
          if (event === "interrupted") setRecovering(true);
          if (event === "connected" || event === "restored") setRecovering(false);
        })
        .on("camera-error", () => {
          if (!disposed) setProblem("Check camera and microphone permissions or choose another device.");
        })
        .on("nonfatal-error", () => {
          if (!disposed) {
            setProblem("Daily reported a media issue. Check your devices and try again.");
            sync();
          }
        })
        .on("error", () => {
          if (disposed) return;
          setReady(false);
          setRecovering(false);
          setSharing(false);
          setParticipants([]);
          onCall?.(null);
          setProblem("Video unavailable. Check your connection, then reconnect.");
        });
      await instance.join({ url: roomUrl, token });
    }).catch(() => {
      if (!disposed) setProblem("Could not connect to Daily. Check your connection, then reconnect.");
    });
    return () => {
      disposed = true;
      call.current = null;
      onCall?.(null);
      if (instance) void instance.destroy().catch(() => {});
    };
  }, [onCall, roomUrl, token]);

  const roster = managed && (!managedCall || !ready) ? [] : participants;
  const local = roster.find((participant) => participant.local) ?? null;
  const others = roster.filter((participant) => !participant.local).sort((a, b) =>
    Number(b.user_id === teacherId) - Number(a.user_id === teacherId) || a.session_id.localeCompare(b.session_id),
  );
  useEffect(() => {
    if (!onPickerRoster) return;
    onPickerRoster(participants.filter((participant) => !participant.local && participant.user_id !== teacherId)
      .sort((a, b) => a.session_id.localeCompare(b.session_id))
      .map((participant) => participant.user_id));
  }, [onPickerRoster, participants, teacherId]);

  const activeFrame = roulette ? frame : null;
  const highlight = (participant: DailyParticipant | null) =>
    participant && activeFrame?.userId === participant.user_id ? (activeFrame.done ? "winner" : "spin") : undefined;
  const inDock = study && host && desktop && dock !== null;
  const mic = local?.tracks.audio.state === "playable";
  const camera = local?.tracks.video.state === "playable";
  const presenter = others.find((participant) => playable(participant.tracks.screenVideo));
  const localScreen = local?.tracks.screenVideo;
  const localShare = sharing ? localScreen?.persistentTrack ?? localScreen?.track : undefined;
  const supportsInk = Boolean(inkSessionId || sharedInkController || teaching);
  const presentation = supportsInk && host && sharing ? localShare : playable(presenter?.tracks.screenVideo);
  const persistedInk = useClassroomInk(teaching ? undefined : inkSessionId, sharing || Boolean(presentation));
  const { ink, send: sendInk, error: inkError } = teaching?.controller ?? sharedInkController ?? persistedInk;
  const focusedShare = Boolean((compact || sharedInkController) && presentation);
  useEffect(() => { if (focusedShare) setControlPosition(null); }, [focusedShare]);
  useEffect(() => {
    onShareFocus?.(focusedShare);
    return () => onShareFocus?.(false);
  }, [focusedShare, onShareFocus]);
  const sharedInk = host && ink?.screen?.id !== screenGeneration.current ? null : ink?.screen ?? null;
  const canAnnotate = Boolean(presentation && sharedInk && shareRatio && (host || ink?.studentPens));

  useEffect(() => {
    if (!supportsInk || !host || !sharing) return;
    const id = crypto.randomUUID();
    screenGeneration.current = id;
    void sendInk({ action: "start_screen", id });
    return () => {
      screenGeneration.current = null;
      void sendInk({ action: "stop_screen", id });
    };
  }, [host, supportsInk, sendInk, sharing]);

  useEffect(() => {
    const settings = presentation?.getSettings?.();
    setShareRatio(settings?.width && settings.height ? settings.width / settings.height : null);
    setDrawOnScreen(false);
  }, [presentation]);

  async function toggleDeviceMenu() {
    if (deviceMenu) { setDeviceMenu(false); return; }
    const client = call.current;
    if (!client) return;
    try {
      const [{ devices: next }, current] = await Promise.all([client.enumerateDevices(), client.getInputDevices()]);
      if (call.current !== client) return;
      setDevices(next);
      setSelection(Object.fromEntries(deviceKinds.map(([, , key]) => {
        const input = current[key];
        return [key, "deviceId" in input ? input.deviceId : ""];
      })));
      setDeviceMenu(true);
    } catch {
      if (call.current === client) setProblem("Could not list devices.");
    }
  }

  async function setDevice(kind: "mic" | "camera" | "speaker", id: string) {
    const client = call.current;
    if (!client) return;
    try {
      if (kind === "speaker") await client.setOutputDeviceAsync({ outputDeviceId: id });
      else await client.setInputDevicesAsync(kind === "mic" ? { audioDeviceId: id } : { videoDeviceId: id });
      if (call.current === client) setSelection((previous) => ({ ...previous, [kind]: id }));
    } catch {
      if (call.current === client) setProblem("Could not switch devices.");
    }
  }

  const changeMedia = (action: (client: DailyCall) => void) => {
    if (!call.current) return;
    try { setProblem(""); action(call.current); }
    catch { setProblem("Could not change the call controls. Check browser permissions."); }
  };

  const askForDevices = Boolean(managed && ready && local && !deviceChoiceMade && !mic && !camera);
  const stopSharing = () => changeMedia((client) => client.stopScreenShare());

  const controls = ready ? <div className={styles.controlArea}>
    {askForDevices && (
      <div className={styles.devicePrompt} role="group" aria-label="Choose camera and microphone">
        <button type="button" onClick={() => {
          setDeviceChoiceMade(true);
          changeMedia((client) => {
            client.setLocalAudio(true);
            client.setLocalVideo(true);
          });
        }}>Enable camera and mic</button>
        <button type="button" onClick={() => setDeviceChoiceMade(true)}>Keep off</button>
      </div>
    )}
    {sharing ? <p role="status" className={styles.sharing}>Sharing your screen</p> : null}
    <div className={styles.toolbar} aria-label="Call controls">
      <IconControl label={mic ? "Mute microphone" : "Turn microphone on"} active={mic}
        onClick={() => { setDeviceChoiceMade(true); changeMedia((client) => client.setLocalAudio(!mic)); }}>
        {mic ? <Mic size={19} aria-hidden="true" /> : <MicOff size={19} aria-hidden="true" />}
      </IconControl>
      <IconControl label={camera ? "Turn camera off" : "Turn camera on"} active={camera}
        onClick={() => { setDeviceChoiceMade(true); changeMedia((client) => client.setLocalVideo(!camera)); }}>
        {camera ? <Camera size={19} aria-hidden="true" /> : <CameraOff size={19} aria-hidden="true" />}
      </IconControl>
      {host ? <IconControl label={sharing ? "Stop sharing" : "Share screen"} active={sharing}
        onClick={() => changeMedia((client) => sharing ? client.stopScreenShare() : client.startScreenShare())}>
        {sharing ? <Square size={18} aria-hidden="true" /> : <MonitorUp size={19} aria-hidden="true" />}
      </IconControl> : null}
      <IconControl label={deviceMenu ? "Close devices" : "Devices"} active={deviceMenu} onClick={() => void toggleDeviceMenu()}>
        <Settings2 size={19} aria-hidden="true" />
      </IconControl>
    </div>
    {deviceMenu ? <div className={styles.devices} aria-label="Call devices">
      {deviceKinds.map(([deviceKind, label, key]) => {
        const choices = devices.filter((device) => device.kind === deviceKind && device.deviceId);
        return choices.length ? <label key={key}>{label}
          <select value={selection[key] || "default"} onChange={(event) => void setDevice(key, event.target.value)}>
            {!choices.some(({deviceId}) => deviceId === "default") ? <option value="default">System default</option> : null}
            {choices.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{device.label || `${label} ${index + 1}`}</option>)}
          </select>
        </label> : null;
      })}
      {!devices.some(({deviceId, kind}) => deviceId && deviceKinds.some(([supported]) => supported === kind))
        ? <p>Allow browser access to list devices.</p> : null}
    </div> : null}
  </div> : null;

  const meetingBar = compact && host && !study;
  const selfControls = compact && !inDock && !meetingBar ? <button ref={controlButton} type="button" className={styles.tileControl}
    aria-label="Classroom controls" title="Classroom controls" aria-expanded={Boolean(controlPosition)}
    onClick={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      setControlPosition((current) => current ? null : {
        left: Math.max(8, Math.min(box.right - 280, window.innerWidth - 288)),
        top: Math.max(8, Math.min(box.bottom + 6, window.innerHeight - 330)),
      });
    }}><Settings2 size={19} aria-hidden="true" /></button> : null;
  const selfTile = <Tile participant={local} name="You" speaking={activeSpeaker === local?.session_id} highlight={highlight(local)}>
    {compact ? <span className={styles.callStatus} role="status" aria-label={ready && !recovering ? 'Call connected' : 'Connecting video'} data-connected={ready && !recovering || undefined} /> : null}
    {selfControls}
    {compact && inDock ? <div className={styles.videoControls}>{controls}</div> : null}
  </Tile>;

  const shareStage = presentation ? (
        <div className={styles.share} data-screen-ink={supportsInk || undefined} data-focused-share={focusedShare || undefined}>
          {supportsInk ? (
            <div className={styles.screenFrame}>
              <div className={styles.screenContent} style={shareRatio ? { aspectRatio: shareRatio, width: `min(100cqw, calc(100cqh * ${shareRatio}))` } : undefined}>
                <MediaTrack track={presentation} label="Shared screen" onRatio={setShareRatio} />
                {sharedInk && shareRatio ? (
                  <ClassroomInkCanvas key={sharedInk.id} surface={sharedInk} overlay
                    label="Draw on shared screen" color={host ? 'red' : 'teal'} drawing={(host && teaching ? teaching.drawing : drawOnScreen) && canAnnotate}
                    onStroke={(stroke) => sendInk({ action: "stroke", surface: "screen", surfaceId: sharedInk.id, stroke })} />
                ) : null}
              </div>
              {!focusedShare && !host && canAnnotate ? <div className={styles.screenPen}>
                <IconControl label="Pen on shared screen" active={drawOnScreen} onClick={() => setDrawOnScreen((value) => !value)}>
                  <PenLine size={17} aria-hidden="true" />
                </IconControl>
              </div> : null}
            </div>
          ) : <MediaTrack track={presentation} label="Shared screen" />}
          <span className={styles.name} role="status">{host && sharing ? "Sharing your screen" : "Shared screen"}</span>
          {inkError && focusedShare ? <p role="status" className={styles.shareProblem}>{inkError}</p> : null}
        </div>
  ) : null;

  return <section aria-label="Class video and audio" data-media-provider="daily-call-object" data-media-phase={ready && !recovering ? "joined" : "connecting"}
    data-media-error={problem ? true : undefined} data-compact-media={compact || undefined} data-study={study || undefined}
    style={compact ? { '--participant-count': Math.max(1, roster.length) } as React.CSSProperties : undefined} className={`flex min-h-0 flex-1 flex-col ${className ?? ""} ${styles.surface}`}>
    {trayHeader}
    {recovering ? <p role="status" className={styles.problem}>Reconnecting to Daily…</p> : null}
    {problem ? <div className={styles.problem}>
      <p role="alert">{problem}</p>
      {!ready && onReconnect ? <button type="button" onClick={onReconnect}>Reconnect video</button> : null}
    </div> : null}
    <div className={styles.gallery} data-study={study || undefined} data-dock={inDock || undefined} data-class-roster={Boolean(managed && !compact) || undefined} data-compact-roster={compact || undefined}>
      {!inDock ? selfTile : null}
      {focusedShare ? createPortal(shareStage, document.body) : shareStage}
      <div className={styles.others}>
        {others.map((participant) => <Tile key={participant.session_id} participant={participant}
          name={participant.user_name || "Participant"} speaking={participant.session_id === activeSpeaker} highlight={highlight(participant)} />)}
        {!others.length ? <p className={styles.empty}>{ready ? "Waiting for others" : "Connecting video…"}</p> : null}
      </div>
    </div>
    {others.flatMap((participant) => (["audio", "screenAudio"] as const).map((kind) => {
      const track = playable(participant.tracks[kind]);
      return track ? <MediaTrack key={participant.session_id + kind} track={track} audio
        label={kind === "screenAudio" ? "shared audio" : participant.user_name || "participant audio"} /> : null;
    }))}
    {inkError && presentation && !focusedShare ? <p role="status" className={styles.problem}>{inkError}</p> : null}
    {activeFrame?.done ? <span className="sr-only" role="status">{activeFrame.userId === local?.user_id
      ? "You were picked"
      : `${others.find((participant) => participant.user_id === activeFrame.userId)?.user_name ?? "A learner"} was picked`}</span> : null}
    {!inDock && headerClock && timer ? createPortal(timer, headerClock) : null}
    {ready && ((host && sharing && (managed || sharedInkController)) || focusedShare) ? (
      <FloatingClassVideo focusOnOpen={compact} controls={<>
        {activeMediaControls}
        {supportsInk && (host || canAnnotate) ? <>
          <IconControl label="Pen on shared screen" disabled={!canAnnotate}
            active={canAnnotate && (teaching?.host ? teaching.drawing : drawOnScreen)} onClick={() => teaching?.host ? teaching.setDrawing(!teaching.drawing) : setDrawOnScreen((value) => !value)}>
            <PenLine size={19} aria-hidden="true" />
          </IconControl>
          {host ? <IconControl label="Student pens" disabled={!ink}
            active={ink?.studentPens} onClick={() => { if (ink) void sendInk({ action: "student_pens", enabled: !ink.studentPens }); }}>
            <Pencil size={19} aria-hidden="true" />
          </IconControl> : null}
        </> : null}
        {host ? <IconControl label="Stop screen share" active onClick={stopSharing}>
          <Square size={18} aria-hidden="true" />
        </IconControl> : null}
        {compact ? <IconControl label={mic ? "Mute microphone" : "Turn microphone on"} active={mic}
          onClick={() => changeMedia((client) => client.setLocalAudio(!mic))}>
          {mic ? <Mic size={19} aria-hidden="true" /> : <MicOff size={19} aria-hidden="true" />}
        </IconControl> : null}
        {compact ? <IconControl label={camera ? "Turn camera off" : "Turn camera on"} active={camera}
          onClick={() => changeMedia((client) => client.setLocalVideo(!camera))}>
          {camera ? <Camera size={19} aria-hidden="true" /> : <CameraOff size={19} aria-hidden="true" />}
        </IconControl> : null}
        {!host && onLeave ? <IconControl label="Leave classroom" onClick={onLeave}>
          <LogOut size={19} aria-hidden="true" />
        </IconControl> : null}
      </>}>
        <div className={styles.floatingTile}><Tile participant={local} name="You" /></div>
        {others.map((participant) => (
          <div key={participant.session_id} className={styles.floatingTile}>
            <Tile participant={participant} name={participant.user_name || "Participant"} />
          </div>
        ))}
      </FloatingClassVideo>
    ) : null}
    {meetingBar ? <nav className={styles.meetingBar} data-teacher-meetingbar aria-label="Teacher meeting controls">
      {controls}
      {teaching ? <TeacherWritingControls /> : null}
      {roomActions?.(() => {})}
      <div ref={teaching?.setToolsTarget} />
    </nav> : null}
    {compact && !meetingBar && controlPosition ? createPortal(<div ref={controlPanel} className={styles.callMenu} role="group" aria-label="Classroom controls"
      style={controlPosition}>{controls}
      {host && teaching ? <div className="mt-2 rounded-lg bg-slate-50 p-2 text-slate-900"><TeacherWritingControls /></div> : null}
      {roomActions?.(() => setControlPosition(null))}</div>, document.body) : null}
    {inDock ? createPortal(<div className={styles.dock} data-class-roster={Boolean(managed && !compact) || undefined} aria-label="Teacher self preview and call controls">
      {timer ? <div className={styles.dockTimer}>{timer}</div> : null}
      {selfTile}
      {compact && host ? <>
        <div className={styles.teacherTools} data-teacher-tools>
          <TeacherWritingControls />
          {roomActions?.(() => {})}
          <div ref={teaching?.setToolsTarget} />
        </div>
      </> : !compact ? controls : null}
    </div>, dock) : compact ? null : controls}
  </section>;
}
