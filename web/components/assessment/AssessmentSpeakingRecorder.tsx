"use client";

import { clearRecordingDraft, readRecordingDraft, writeRecordingDraft, type RecordingDraftScope } from "@/lib/homework-media/recording-draft";
import { mediaUrl } from "@/lib/media/public-media-url";
import { useEffect, useRef, useState } from "react";
import { CircleStop, Mic, RotateCcw, Save } from "lucide-react";
import { saveAssessmentSpeakingRecording } from "@/lib/actions/assessment-speaking";
import { saveHomeworkCollectionSpeakingRecording } from "@/lib/actions/homework-collection-speaking";
import { saveHomeworkTemplateSpeakingRecording } from "@/lib/actions/homework-template-speaking";
import type { AssessmentSpeakingRecording } from "@/lib/assessment";
import { StudentActionFailureNotice } from "@/components/homework/StudentActionFailureNotice";
import { useStudentActionAuthFailure } from "@/lib/auth/use-student-action-auth-failure";

type Props = {
  homeworkId?: string;
  studentId?: string;
  partId: string;
  responseId: string;
  maxDurationSeconds: number;
  initialRecording?: AssessmentSpeakingRecording;
  onSaved: (recording: AssessmentSpeakingRecording) => void;
  submissionKind?: "assessment" | "homework-template" | "homework-collection";
};

function formatTime(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function AssessmentSpeakingRecorder(props: Props) {
  return <RecordingSession key={JSON.stringify([props.studentId, props.homeworkId, props.submissionKind, props.partId, props.responseId])} {...props} />;
}

function RecordingSession({ homeworkId, studentId, partId, responseId, maxDurationSeconds, initialRecording, onSaved, submissionKind = "assessment" }: Props) {
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState(initialRecording?.url ?? "");
  const [saved, setSaved] = useState(Boolean(initialRecording));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { authFailure, captureAuthFailure, clearAuthFailure } =
    useStudentActionAuthFailure();
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const mounted = useRef(false);
  const busy = useRef(false);
  const clipId = useRef("");
  const previewRef = useRef(initialRecording?.url ?? "");
  const deviceWrite = useRef<Promise<void>>(Promise.resolve());
  const scope = useRef<RecordingDraftScope | null>(homeworkId && studentId ? { homeworkId, studentId, kind: submissionKind, partId, responseId } : null);
  const [ready, setReady] = useState(!scope.current);
  const [device, setDevice] = useState<"none" | "keeping" | "kept" | "unavailable">("none");
  function showPreview(url: string) {
    if (previewRef.current.startsWith("blob:")) URL.revokeObjectURL(previewRef.current);
    previewRef.current = url; setPreviewUrl(url);
  }

  const stop = () => recorderRef.current?.state === "recording" && recorderRef.current.stop();

  useEffect(() => {
    let active = true;
    mounted.current = true;
    if (scope.current) void readRecordingDraft(scope.current).then(local => {
      if (!active || !mounted.current) return;
      if (local) {
        clipId.current = local.id; setBlob(local.blob); setElapsedMs(local.durationMs);
        showPreview(URL.createObjectURL(local.blob)); setSaved(false); setDevice("kept");
      }
    }).catch(() => { if (active && mounted.current) setDevice("unavailable"); }).finally(() => { if (active && mounted.current) setReady(true); });
    return () => {
      active = false;
      mounted.current = false;
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks().forEach(track => track.stop());
      if (previewRef.current.startsWith("blob:")) URL.revokeObjectURL(previewRef.current);
    };
  }, []);
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (recording || (blob && !saved && device !== "kept")) { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [recording, blob, saved, device]);

  const start = async () => {
    if (busy.current || !ready || recorderRef.current?.state === "recording") return;
    busy.current = true;
    setError("");
    clearAuthFailure();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      busy.current = false;
      setError("Recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const duration = Math.min(Date.now() - startedAtRef.current, maxDurationSeconds * 1000);
        const nextBlob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (!nextBlob.size) {
          if (mounted.current) { setRecording(false); setError("No audio was captured. Please record again."); }
          stream.getTracks().forEach(track => track.stop());
          if (timerRef.current) window.clearInterval(timerRef.current);
          return;
        }
        const id = crypto.randomUUID();
        clipId.current = id;
        if (scope.current && nextBlob.size) {
          if (mounted.current) setDevice("keeping");
          deviceWrite.current = writeRecordingDraft(scope.current, { id, blob: nextBlob, durationMs: duration, createdAt: startedAtRef.current })
            .then(() => { if (mounted.current) setDevice("kept"); })
            .catch(() => { if (mounted.current) setDevice("unavailable"); });
        }
        if (mounted.current) {
          setBlob(nextBlob); showPreview(URL.createObjectURL(nextBlob));
          setElapsedMs(duration); setRecording(false); setSaved(false);
        }
        stream.getTracks().forEach((track) => track.stop());
        if (timerRef.current) window.clearInterval(timerRef.current);
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setBlob(null);
      setSaved(false);
      setDevice("none");
      setRecording(true);
      recorder.start(250);
      timerRef.current = window.setInterval(() => {
        const duration = Date.now() - startedAtRef.current;
        setElapsedMs(Math.min(duration, maxDurationSeconds * 1000));
        if (duration >= maxDurationSeconds * 1000) stop();
      }, 250);
    } catch {
      streamRef.current?.getTracks().forEach(track => track.stop());
      if (mounted.current) setError("Microphone access was not available. Check the browser permission and try again.");
    } finally { busy.current = false; }
  };

  const save = async () => {
    if (!blob || busy.current || saved) return;
    busy.current = true;
    const savingClip = clipId.current;
    setSaving(true);
    setError("");
    clearAuthFailure();
    if (!homeworkId) {
      const pilotRecording = { id: `pilot-${partId}-${Date.now()}`, partId, responseId, durationMs: elapsedMs, url: previewUrl };
      setSaved(true);
      onSaved(pilotRecording);
      setSaving(false);
      busy.current = false;
      return;
    }
    const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const formData = new FormData();
    formData.set("homework_id", homeworkId);
    formData.set("part_id", partId);
    formData.set("response_id", responseId);
    formData.set("duration_ms", String(elapsedMs));
    formData.set("audio", new File([blob], `answer.${extension}`, { type: blob.type || "audio/webm" }));
    try {
      const result = submissionKind === "homework-template"
        ? await saveHomeworkTemplateSpeakingRecording(formData)
        : submissionKind === "homework-collection"
          ? await saveHomeworkCollectionSpeakingRecording(formData)
          : await saveAssessmentSpeakingRecording(formData);
      if (!mounted.current || clipId.current !== savingClip) return;
      if (!result.ok) {
        const action =
          submissionKind === "homework-template"
            ? "save_template_speaking"
            : submissionKind === "homework-collection"
              ? "save_collection_speaking"
              : "save_assessment_speaking";
        if (captureAuthFailure(result, action)) return;
        setError(result.error);
        return;
      }
      await deviceWrite.current;
      if (!mounted.current || clipId.current !== savingClip) return;
      if (scope.current) await clearRecordingDraft(scope.current, savingClip).catch(() => {});
      if (!mounted.current) return;
      setSaved(true); setDevice("none");
      showPreview(result.recording.url || previewUrl);
      onSaved(result.recording);
    } catch { if (mounted.current) setError("We couldn't upload your recording. Your clip is still here. Check your connection and try again."); }
    finally { busy.current = false; if (mounted.current) setSaving(false); }
  };

  if (!ready) return <p role="status">Opening your recorded answer.</p>;

  return <section className="rounded-2xl border-2 border-violet-200 bg-violet-50 p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[0.15em] text-violet-800">Your spoken answer</p><p className="mt-1 text-sm font-bold text-slate-600">Record one clear response. Maximum {formatTime(maxDurationSeconds * 1000)}.</p></div><span className={`rounded-full px-3 py-1 text-xs font-black ${saved ? "bg-emerald-100 text-emerald-800" : "bg-white text-slate-600"}`}>{saved ? "Saved" : recording ? `Recording ${formatTime(elapsedMs)}` : "Not saved"}</span></div>
    {device === "keeping" ? <p role="status">Keeping your recording on this device…</p> : device === "kept" && !saved ? <p role="status">Recording kept on this device. Save answer to send it to your teacher.</p> : device === "unavailable" ? <p role="alert">This device cannot keep a recording backup. Save your answer before leaving.</p> : null}
    {previewUrl ? <audio controls preload="metadata" src={mediaUrl(previewUrl)} className="mt-4 w-full" aria-label="Play your recorded answer" /> : null}
    <div className="mt-4 flex flex-wrap gap-2">
      {recording ? <button type="button" onClick={stop} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-red-600 px-4 font-black text-white"><CircleStop className="h-5 w-5" />Stop</button> : <button type="button" onClick={() => void start()} disabled={saving} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#17375e] px-4 font-black text-white disabled:opacity-50">{previewUrl ? <RotateCcw className="h-5 w-5" /> : <Mic className="h-5 w-5" />}{previewUrl ? "Record again" : "Start recording"}</button>}
      {blob && !recording ? <button type="button" onClick={() => void save()} disabled={saving || saved} className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#17375e] bg-[#ffd34f] px-4 font-black text-[#17375e] disabled:opacity-50"><Save className="h-5 w-5" />{saving ? "Saving…" : saved ? "Saved" : homeworkId ? "Save answer" : "Keep pilot recording"}</button> : null}
    </div>
    {authFailure && homeworkId ? (
      <div className="mt-3">
        <StudentActionFailureNotice
          failure={authFailure.failure}
          homeworkId={homeworkId}
          action={authFailure.action}
          onRetry={clearAuthFailure}
        />
      </div>
    ) : null}
    {error ? <p role="alert" className="mt-3 rounded-xl bg-red-100 p-3 text-sm font-bold text-red-800">{error}</p> : null}
    {!homeworkId ? <p className="mt-3 text-xs font-bold text-violet-800">Pilot recordings stay only in this browser tab. Assigned homework uploads them privately for the teacher.</p> : null}
  </section>;
}
