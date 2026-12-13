"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MEDIA_PICKER_PAGE_SIZE } from "@/components/teacher/media/mediaPickerConstants";
import { searchTeacherMedia, uploadTeacherMedia, type MediaAssetRow } from "@/lib/actions/media";
import { createAudioMediaRecorder, recordedAudioFile } from "@/lib/media/recorded-audio";

type Props = {
  label: string;
  value: string;
  onChange: (url: string, detail?: { mediaAssetId?: string }) => void;
  disabled?: boolean;
  compact?: boolean;
  /** Prefill media-library search when opening the picker. */
  libraryQueryHint?: string;
  /** Soft-label new uploads with this item name in the media library. */
  uploadItemName?: string;
  /** When set, default the picker to media linked to this dictionary id. */
  lexiconId?: string;
};

export function AudioUrlControls({
  label,
  value,
  onChange,
  disabled,
  compact,
  libraryQueryHint,
  uploadItemName,
  lexiconId,
}: Props) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const librarySearchRef = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [linkedOnly, setLinkedOnly] = useState(Boolean(lexiconId));
  const [assets, setAssets] = useState<MediaAssetRow[]>([]);
  const [libTotal, setLibTotal] = useState(0);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [libLoading, setLibLoading] = useState(false);
  const [libLoadingMore, setLibLoadingMore] = useState(false);
  const [libErr, setLibErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [preparingMic, setPreparingMic] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordCountdown, setRecordCountdown] = useState<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<BlobPart[]>([]);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const countdownStartTimeoutRef = useRef<number | null>(null);
  const recordingFlowActiveRef = useRef(false);

  useEffect(() => {
    if (!libraryOpen) return;
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      setLibLoading(true);
      setLibErr(null);
      searchTeacherMedia({
        kind: "audio",
        q: libraryQuery.trim(),
        limit: MEDIA_PICKER_PAGE_SIZE,
        offset: 0,
        ...(linkedOnly && lexiconId ? { lexiconId } : {}),
      })
        .then(({ rows, total }) => {
          if (!cancelled) {
            setAssets(rows);
            setLibTotal(total);
          }
        })
        .catch((e: unknown) => {
          if (!cancelled) setLibErr(e instanceof Error ? e.message : "Failed to load library");
        })
        .finally(() => {
          if (!cancelled) setLibLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [libraryOpen, libraryQuery, linkedOnly, lexiconId]);

  const loadMoreLibrary = useCallback(async () => {
    if (libLoadingMore || libLoading || assets.length >= libTotal) return;
    setLibLoadingMore(true);
    setLibErr(null);
    try {
      const { rows, total } = await searchTeacherMedia({
        kind: "audio",
        q: libraryQuery.trim(),
        limit: MEDIA_PICKER_PAGE_SIZE,
        offset: assets.length,
        ...(linkedOnly && lexiconId ? { lexiconId } : {}),
      });
      setLibTotal(total);
      setAssets((prev) => [...prev, ...rows]);
    } catch (e: unknown) {
      setLibErr(e instanceof Error ? e.message : "Failed to load more");
    } finally {
      setLibLoadingMore(false);
    }
  }, [libLoadingMore, libLoading, assets.length, libTotal, libraryQuery, linkedOnly, lexiconId]);

  useEffect(() => {
    return () => {
      recordingFlowActiveRef.current = false;
      if (recorderRef.current?.state !== "inactive") recorderRef.current?.stop();
      if (recordStreamRef.current) {
        for (const t of recordStreamRef.current.getTracks()) t.stop();
        recordStreamRef.current = null;
      }
      if (countdownIntervalRef.current != null) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      if (countdownStartTimeoutRef.current != null) {
        window.clearTimeout(countdownStartTimeoutRef.current);
        countdownStartTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!libraryOpen) return;
    setLibraryQuery(libraryQueryHint?.trim() ?? "");
    setLinkedOnly(Boolean(lexiconId?.trim()));
  }, [libraryOpen, libraryQueryHint, lexiconId]);

  useEffect(() => {
    if (!libraryOpen) return;
    const raf = window.requestAnimationFrame(() => {
      librarySearchRef.current?.focus();
      librarySearchRef.current?.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [libraryOpen]);

  useEffect(() => {
    if (!libraryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLibraryOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [libraryOpen]);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setUploadErr(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("file", f);
      if (uploadItemName?.trim()) {
        fd.set("meta_item_name", uploadItemName.trim());
      }
      const r = await uploadTeacherMedia(fd, "audio");
      onChange(r.url, { mediaAssetId: r.id });
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function releaseRecordingStream() {
    if (!recordStreamRef.current) return;
    for (const track of recordStreamRef.current.getTracks()) track.stop();
    recordStreamRef.current = null;
  }

  function startPreparedRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "inactive") {
      recordingFlowActiveRef.current = false;
      releaseRecordingStream();
      setUploadErr("The microphone could not start. Please try again.");
      return;
    }
    try {
      recorder.start();
      setRecording(true);
    } catch (err) {
      recordingFlowActiveRef.current = false;
      recorderRef.current = null;
      releaseRecordingStream();
      setUploadErr(err instanceof Error ? err.message : "Could not start recording");
    }
  }

  async function startRecordingWithCountdown() {
    if (
      recordingFlowActiveRef.current ||
      recording ||
      recordCountdown != null ||
      disabled ||
      uploading
    ) return;
    recordingFlowActiveRef.current = true;
    setPreparingMic(true);
    setUploadErr(null);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!recordingFlowActiveRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      const recorder = createAudioMediaRecorder(stream);
      recordStreamRef.current = stream;
      recorderRef.current = recorder;
      recordChunksRef.current = [];
      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        recordingFlowActiveRef.current = false;
        recorderRef.current = null;
        const parts = recordChunksRef.current;
        recordChunksRef.current = [];
        releaseRecordingStream();
        if (!parts.length) return;
        setUploading(true);
        try {
          const file = recordedAudioFile(
            parts,
            recorder.mimeType,
            `recorded-${new Date().toISOString().replace(/[:.]/g, "-")}`,
          );
          const fd = new FormData();
          fd.set("file", file);
          if (uploadItemName?.trim()) {
            fd.set("meta_item_name", uploadItemName.trim());
          }
          const r = await uploadTeacherMedia(fd, "audio");
          onChange(r.url, { mediaAssetId: r.id });
        } catch (err) {
          setUploadErr(err instanceof Error ? err.message : "Recording upload failed");
        } finally {
          setUploading(false);
        }
      };
      setPreparingMic(false);
      setRecordCountdown(3);
      countdownIntervalRef.current = window.setInterval(() => {
        setRecordCountdown((prev) => {
          if (prev == null) return prev;
          if (prev <= 1) {
            if (countdownIntervalRef.current != null) {
              window.clearInterval(countdownIntervalRef.current);
              countdownIntervalRef.current = null;
            }
            return null;
          }
          return prev - 1;
        });
      }, 1000);
      countdownStartTimeoutRef.current = window.setTimeout(() => {
        countdownStartTimeoutRef.current = null;
        startPreparedRecording();
      }, 3000);
    } catch (err) {
      recordingFlowActiveRef.current = false;
      if (stream) {
        for (const track of stream.getTracks()) track.stop();
      }
      recordStreamRef.current = null;
      recorderRef.current = null;
      setUploadErr(err instanceof Error ? err.message : "Could not start recording");
    } finally {
      setPreparingMic(false);
    }
  }

  function stopRecording() {
    if (!recording) return;
    setRecording(false);
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && rec.state !== "inactive") rec.stop();
  }

  return (
    <div className="space-y-2">
      <span className={compact ? "text-xs font-medium text-neutral-800" : "mt-2 block text-sm font-medium text-neutral-800"}>
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/ogg,audio/webm,audio/mp4,audio/x-m4a,audio/aac"
          className="hidden"
          disabled={disabled || uploading || preparingMic || recordCountdown != null}
          onChange={(e) => void onFileChange(e)}
        />
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => fileRef.current?.click()}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-neutral-50 active:bg-neutral-200 disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "Upload"}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setLibraryOpen(true)}
          className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-neutral-50 active:bg-neutral-200 disabled:opacity-50"
        >
          Asset library
        </button>
        <button
          type="button"
          disabled={disabled || uploading || preparingMic || recordCountdown != null}
          onClick={() =>
            recording ? stopRecording() : startRecordingWithCountdown()
          }
          className={`rounded border px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${
            recording ?
              "border-red-300 bg-red-50 text-red-700 hover:bg-red-100 active:bg-red-200"
            : "border-neutral-300 bg-white hover:bg-neutral-50 active:bg-neutral-200"
          }`}
        >
          {recording ?
            "Stop recording"
          : preparingMic ?
            "Preparing microphone..."
          : recordCountdown != null ?
            `Starting in ${recordCountdown}...`
          : "Record"}
        </button>
      </div>
      {recordCountdown != null ? (
        <p className="text-xs font-semibold text-amber-700">
          Recording starts in {recordCountdown} second{recordCountdown === 1 ? "" : "s"}...
        </p>
      ) : null}
      {preparingMic ? (
        <p className="text-xs font-semibold text-blue-700" role="status">
          Preparing your microphone...
        </p>
      ) : null}
      {uploadErr ? <p className="text-sm text-red-700">{uploadErr}</p> : null}
      <label htmlFor={inputId} className="sr-only">
        Audio URL
      </label>
      <input
        id={inputId}
        type="url"
        className="mt-1 w-full rounded border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900 shadow-sm"
        placeholder="Or paste audio URL"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {value ? (
        <audio className="mt-2 w-full max-w-md" controls preload="metadata" src={mediaUrl(value)}>
          Your browser does not support audio playback.
        </audio>
      ) : null}

      {libraryOpen && typeof document !== "undefined" ?
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Audio library"
            onClick={() => setLibraryOpen(false)}
          >
            <div
              className="max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b px-4 py-3">
                <h3 className="font-semibold">Shared audio library</h3>
                <button
                  type="button"
                  className="rounded px-2 py-1 text-sm font-semibold text-neutral-600 underline hover:bg-neutral-100 active:bg-neutral-200"
                  onClick={() => setLibraryOpen(false)}
                >
                  Close
                </button>
              </div>
              <div className="max-h-[calc(85vh-3.5rem)] overflow-y-auto p-4">
                {lexiconId ? (
                  <div className="mb-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={`rounded px-2.5 py-1 text-xs font-semibold ${
                        linkedOnly
                          ? "bg-sky-800 text-white"
                          : "border border-neutral-300 bg-white text-neutral-800"
                      }`}
                      onClick={() => setLinkedOnly(true)}
                    >
                      Linked to this word
                    </button>
                    <button
                      type="button"
                      className={`rounded px-2.5 py-1 text-xs font-semibold ${
                        !linkedOnly
                          ? "bg-sky-800 text-white"
                          : "border border-neutral-300 bg-white text-neutral-800"
                      }`}
                      onClick={() => setLinkedOnly(false)}
                    >
                      Whole library
                    </button>
                  </div>
                ) : null}
                <label className="mb-3 block text-sm">
                  Search library
                  <input
                    ref={librarySearchRef}
                    type="text"
                    value={libraryQuery}
                    onChange={(e) => setLibraryQuery(e.target.value)}
                    placeholder="Search by name, filename, tag, or URL"
                    className="mt-1 block w-full rounded border px-2 py-1 text-sm"
                  />
                </label>
                {libLoading ? (
                  <p className="text-sm text-neutral-600">Loading...</p>
                ) : libErr ? (
                  <p className="text-sm text-red-700">{libErr}</p>
                ) : assets.length === 0 ? (
                  <p className="text-sm text-neutral-600">
                    {libTotal === 0 && !libraryQuery.trim() ?
                      "No audio uploads yet. Use Upload to add audio files."
                    : "No audio matched your search."}
                  </p>
                ) : (
                  <>
                    <p className="mb-2 text-xs text-neutral-500">
                      Showing {assets.length} of {libTotal}
                    </p>
                    <ul className="space-y-2">
                      {assets.map((a) => (
                        <li key={a.id} className="rounded border border-neutral-200 p-2">
                          <button
                            type="button"
                            className="w-full text-left text-sm font-medium text-sky-900 underline underline-offset-2"
                            onClick={() => {
                              onChange(a.public_url, { mediaAssetId: a.id });
                              setLibraryOpen(false);
                            }}
                          >
                            {a.original_filename}
                          </button>
                          <audio className="mt-2 w-full" controls preload="none" src={mediaUrl(a.public_url)}>
                            Your browser does not support audio playback.
                          </audio>
                        </li>
                      ))}
                    </ul>
                    {assets.length < libTotal ? (
                      <div className="mt-4 flex justify-center">
                        <button
                          type="button"
                          disabled={libLoadingMore}
                          onClick={() => void loadMoreLibrary()}
                          className="rounded border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-neutral-50 disabled:opacity-50"
                        >
                          {libLoadingMore ? "Loading…" : "Load more"}
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null}
    </div>
  );
}
