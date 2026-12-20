"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Camera, CameraOff, Mic, MicOff, MonitorUp, Settings2, Square, Volume2,
} from "lucide-react";
import type { DailyCall, DailyMediaDeviceInfo, DailyParticipant, DailyTrackState } from "@daily-co/daily-js";
import styles from "./BetaDailyStudyMedia.module.css";

const desktopTeacher = "(min-width: 1100px) and (min-height: 550px)";
const deviceKinds = [
  ["audioinput", "Microphone", "mic"],
  ["videoinput", "Camera", "camera"],
  ["audiooutput", "Speaker", "speaker"],
] as const;

function playable(state: DailyTrackState | undefined) {
  return state?.state === "playable" ? state.persistentTrack ?? state.track : undefined;
}

function MediaTrack({ track, audio, label }: { track: MediaStreamTrack; audio?: boolean; label: string }) {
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
  return <>
    {audio
      ? <audio autoPlay ref={ref as React.Ref<HTMLAudioElement>} />
      : <video autoPlay playsInline muted ref={ref as React.Ref<HTMLVideoElement>} aria-label={label} />}
    {blocked ? <button type="button" className={styles.icon} title={`Play ${label}`}
      aria-label={`Play ${label}`} onClick={() => void ref.current?.play().then(() => setBlocked(false)).catch(() => {})}>
      <Volume2 aria-hidden="true" size={18} />
    </button> : null}
  </>;
}

function Tile({ participant, name, speaking }: { participant: DailyParticipant | null; name: string; speaking?: boolean }) {
  const video = playable(participant?.tracks.video);
  return <div className={styles.tile} data-speaking={speaking || undefined}>
    {video ? <MediaTrack track={video} label={`${name} camera`} /> : <div className={styles.avatar} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </div>}
    <span className={styles.name}>
      {name}
      {participant?.tracks.audio.state !== "playable" ? <MicOff size={13} aria-label="Mic off" /> : null}
    </span>
  </div>;
}

function IconControl({ label, onClick, active, children }: {
  label: string; onClick: () => void; active?: boolean; children: ReactNode;
}) {
  return <button type="button" className={styles.icon} aria-label={label} aria-pressed={active} title={label} onClick={onClick}>
    {children}
  </button>;
}

type Props = {
  roomUrl: string; token: string; onReconnect: () => void;
  host: boolean; teacherId: string; study: boolean; dock: HTMLDivElement | null;
  className?: string;
};

export function BetaDailyStudyMedia({ roomUrl, token, onReconnect, host, teacherId, study, dock, className }: Props) {
  const call = useRef<DailyCall | null>(null);
  const [ready, setReady] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [problem, setProblem] = useState("");
  const [participants, setParticipants] = useState<DailyParticipant[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState("");
  const [deviceMenu, setDeviceMenu] = useState(false);
  const [devices, setDevices] = useState<DailyMediaDeviceInfo[]>([]);
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [sharing, setSharing] = useState(false);
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(desktopTeacher);
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    let disposed = false;
    let instance: DailyCall | undefined;
    const sync = () => {
      if (!disposed && instance) setParticipants(Object.values(instance.participants()));
    };
    void import("@daily-co/daily-js").then(async ({ default: Daily }) => {
      if (disposed) return;
      instance = Daily.createCallObject({ startAudioOff: true, startVideoOff: true });
      call.current = instance;
      instance
        .on("joined-meeting", () => {
          if (disposed) return;
          sync();
          setReady(true);
          setRecovering(false);
          setProblem("");
        })
        .on("left-meeting", () => {
          if (disposed) return;
          setReady(false);
          setRecovering(false);
          setParticipants([]);
          setSharing(false);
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
          setProblem("Video unavailable. Check your connection, then reconnect.");
        });
      await instance.join({ url: roomUrl, token });
    }).catch(() => {
      if (!disposed) setProblem("Could not connect to Daily. Check your connection, then reconnect.");
    });
    return () => {
      disposed = true;
      call.current = null;
      if (instance) void instance.destroy().catch(() => {});
    };
  }, [roomUrl, token]);

  const local = participants.find((participant) => participant.local) ?? null;
  const others = participants.filter((participant) => !participant.local).sort((a, b) =>
    Number(b.user_id === teacherId) - Number(a.user_id === teacherId) || a.session_id.localeCompare(b.session_id),
  );
  const inDock = study && host && desktop && dock !== null;
  const mic = local?.tracks.audio.state === "playable";
  const camera = local?.tracks.video.state === "playable";
  const presenter = others.find((participant) => playable(participant.tracks.screenVideo));
  const presentation = playable(presenter?.tracks.screenVideo);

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

  const controls = ready ? <div className={styles.controlArea}>
    {sharing ? <p role="status" className={styles.sharing}>Sharing your screen</p> : null}
    <div className={styles.toolbar} aria-label="Call controls">
      <IconControl label={mic ? "Mute microphone" : "Turn microphone on"} active={mic}
        onClick={() => changeMedia((client) => client.setLocalAudio(!mic))}>
        {mic ? <Mic size={19} aria-hidden="true" /> : <MicOff size={19} aria-hidden="true" />}
      </IconControl>
      <IconControl label={camera ? "Turn camera off" : "Turn camera on"} active={camera}
        onClick={() => changeMedia((client) => client.setLocalVideo(!camera))}>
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

  return <section aria-label="Class video and audio" data-media-phase={ready && !recovering ? "joined" : "connecting"}
    data-media-error={problem ? true : undefined} className={`flex min-h-0 flex-1 flex-col ${className ?? ""} ${styles.surface}`}>
    {recovering ? <p role="status" className={styles.problem}>Reconnecting to Daily…</p> : null}
    {problem ? <div className={styles.problem}>
      <p role="alert">{problem}</p>
      {!ready ? <button type="button" onClick={onReconnect}>Reconnect video</button> : null}
    </div> : null}
    <div className={styles.gallery} data-study={study || undefined} data-dock={inDock || undefined}>
      {!inDock ? <Tile participant={local} name="You" speaking={activeSpeaker === local?.session_id} /> : null}
      {presentation ? <div className={styles.share}><MediaTrack track={presentation} label="Shared screen" /><span className={styles.name}>Shared screen</span></div> : null}
      <div className={styles.others}>
        {others.map((participant) => <Tile key={participant.session_id} participant={participant}
          name={participant.user_name || "Participant"} speaking={participant.session_id === activeSpeaker} />)}
        {!others.length ? <p className={styles.empty}>{ready ? "Waiting for others" : "Connecting video…"}</p> : null}
      </div>
    </div>
    {others.flatMap((participant) => (["audio", "screenAudio"] as const).map((kind) => {
      const track = playable(participant.tracks[kind]);
      return track ? <MediaTrack key={participant.session_id + kind} track={track} audio
        label={kind === "screenAudio" ? "shared audio" : participant.user_name || "participant audio"} /> : null;
    }))}
    {inDock ? createPortal(<div className={styles.dock} aria-label="Teacher self preview and call controls">
      <Tile participant={local} name="You" speaking={activeSpeaker === local?.session_id} />
      {controls}
    </div>, dock) : controls}
  </section>;
}
