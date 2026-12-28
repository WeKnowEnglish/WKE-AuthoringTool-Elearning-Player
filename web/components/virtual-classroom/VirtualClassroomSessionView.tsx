"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { diagnosticFetch } from "@/lib/app-diagnostics/client";
import type { ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";
import { getVirtualClassroomContext, setVirtualClassroomContext } from "@/lib/virtual-classroom/client-context";
import { DAILY_RETRY_DELAYS_MS, canRetryDailyRequest } from "@/lib/daily/recovery";
const VirtualClassroomNativeSessionView = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomNativeSessionView").then((m) => m.VirtualClassroomNativeSessionView),
  { ssr: false, loading: () => <p role="status">Opening classroom.</p> },
);
type ClientContext = NonNullable<ReturnType<typeof getVirtualClassroomContext>>;
function VirtualClassroomResolvedSessionShell({ ctx }: { ctx: ClientContext }) {
  const nativeRequested = ctx.standaloneNativeRealtime === true || ctx.classLinkedNativeRealtime === true;
  const [nativeAttempt, setNativeAttempt] = useState(0);
  const [nativeBootstrap, setNativeBootstrap] = useState<{
    ready: boolean;
    snapshot: ClassroomRuntimeSnapshot | null;
    failed?: boolean;
  } | null>(
    nativeRequested ? null : { ready: false, snapshot: null },
  );

  useEffect(() => {
    if (!nativeRequested) return;
    const controller = new AbortController();
    void diagnosticFetch(
      `/api/virtual-classroom/${encodeURIComponent(ctx.sessionId)}/runtime?readiness=1`,
      { cache: "no-store", signal: controller.signal },
      {
        surface: ctx.role === "host" ? "teacher" : "student",
        phase: "virtual-classroom",
        name: "classroom_bootstrap",
        detail: { sessionId: ctx.sessionId },
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("Classroom recovery is unavailable.");
        const payload = (await response.json().catch(() => null)) as {
          nativeShellReady?: boolean;
          snapshot?: ClassroomRuntimeSnapshot;
        } | null;
        if (nativeRequested && payload?.nativeShellReady !== true) throw new Error("Native classroom is unavailable.");
        setNativeBootstrap({
          ready: response.ok && payload?.nativeShellReady === true,
          snapshot: response.ok ? payload?.snapshot ?? null : null,
        });
      })
      .catch((readinessError) => {
        if (!(readinessError instanceof DOMException && readinessError.name === "AbortError")) {
          setNativeBootstrap({ ready: false, snapshot: null, failed: true });
        }
      });
    return () => controller.abort();
  }, [ctx.sessionId, nativeRequested, nativeAttempt]);

  if (nativeBootstrap?.failed) return <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-slate-700">
    <p role="alert">Couldn’t reconnect to this classroom. Retry to continue.</p>
    <button type="button" className="rounded-lg border bg-white px-4 py-2 font-bold"
      onClick={() => { setNativeBootstrap(null); setNativeAttempt(value => value + 1); }}>Retry connection</button>
  </div>;

  if (nativeRequested && nativeBootstrap === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100 text-slate-700">
        Checking classroom connection…
      </div>
    );
  }

  if (nativeRequested && nativeBootstrap?.ready) {
    return (
      <VirtualClassroomNativeSessionView
        sessionId={ctx.sessionId}
        role={ctx.role}
        userId={ctx.userId}
        displayName={ctx.displayName}
        classId={ctx.classId}
        joinCode={ctx.joinCode}
        initialSnapshot={nativeBootstrap.snapshot}
      />
    );
  }

  return <div role="alert" className="p-6 text-center">This historical classroom is retired. Open a new classroom to teach.</div>;
}

/** Ensures context still matches before rendering the selected classroom shell. */
export function VirtualClassroomSessionGate({ currentUserId }: { currentUserId?: string } = {}) {
  const router = useRouter();
  const [bootstrapped, setBootstrapped] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [ctx, setCtx] = useState(() => null as ReturnType<typeof getVirtualClassroomContext>);

  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/virtual-classroom\/([^/]+)/i);
    const sessionIdFromPath = match?.[1] ? decodeURIComponent(match[1]) : "";
    const stored = getVirtualClassroomContext();
    setCtx(null); setBootstrapped(false); setRestoreError(null);
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let inFlight = false;
    let finished = false;
    const restore = async () => {
      if (controller.signal.aborted || inFlight || finished) return;
      if (!navigator.onLine) { setRestoreError("Waiting for your connection to return…"); return; }
      inFlight = true;
      try {
        const response = await diagnosticFetch(`/api/virtual-classroom/${encodeURIComponent(sessionIdFromPath)}/restore`, {
          method: "POST", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        }, { surface: path.startsWith("/teacher/") ? "teacher" : "student", phase: "virtual-classroom", name: "classroom_restore", detail: { sessionId: sessionIdFromPath } });
        const payload = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          if (!canRetryDailyRequest(response.status, payload.code)) {
            finished = true;
            setRestoreError(payload.error ?? "Please sign in and rejoin this class."); setBootstrapped(true); return;
          }
          throw new Error(payload.error ?? "Classroom connection is temporarily unavailable.");
        }
        const restored = { ...payload, classId: payload.classId ?? "",
          returnHref: stored?.sessionId === sessionIdFromPath && stored.userId === payload.userId ? stored.returnHref : undefined,
        } as ClientContext;
        if (restored.sessionId !== sessionIdFromPath || !restored.userId || !["host", "member"].includes(restored.role)) throw new Error("Could not restore classroom identity.");
        setVirtualClassroomContext(restored);
        finished = true;
        if (payload.landing === "waiting" && restored.role === "member") { router.replace(`/virtual-classroom/${encodeURIComponent(restored.sessionId)}/waiting`); return; }
        setCtx(restored); setBootstrapped(true); setRestoreError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        setRestoreError(error instanceof Error ? error.message : "Reconnecting to your classroom…");
        if (failures < DAILY_RETRY_DELAYS_MS.length) timer = setTimeout(() => void restore(), DAILY_RETRY_DELAYS_MS[failures++]);
        else setBootstrapped(true);
      } finally { inFlight = false; }
    };
    const online = () => { if (timer) clearTimeout(timer); failures = 0; void restore(); };
    window.addEventListener("online", online);
    void restore();
    return () => { controller.abort(); if (timer) clearTimeout(timer); window.removeEventListener("online", online); };
  }, [router, restoreAttempt, currentUserId]);

  if (!bootstrapped) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100 text-slate-700">
        {restoreError ?? "Reconnecting to your classroom…"}
      </div>
    );
  }

  if (!ctx) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center">
        <p className="text-lg font-bold text-slate-900">{restoreError ?? "Join the Virtual Classroom first."}</p>
        <button type="button" onClick={() => setRestoreAttempt(value => value + 1)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">Try reconnecting</button>
        <button
          type="button"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
          onClick={() => router.push("/virtual-classroom/join")}
        >
          Go to join
        </button>
      </div>
    );
  }

  return <VirtualClassroomResolvedSessionShell ctx={ctx} />;
}
