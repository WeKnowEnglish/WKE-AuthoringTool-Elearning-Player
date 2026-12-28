"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { InkPoint, InkStroke, InkSurfaceState } from "@/lib/virtual-classroom/ink";

const colors = { navy: "#172554", red: "#e11d48", teal: "#0f766e" };

function Stroke({ stroke, width }: { stroke: InkStroke; width: number }) {
  const [first, second] = stroke.points;
  const points = (second ? stroke.points : [first, [first[0] + 1, first[1]]]).map(([x, y]) => `${x},${y}`).join(" ");
  return <polyline points={points} fill="none" stroke={colors[stroke.color]}
    strokeLinecap="round" strokeLinejoin="round" strokeWidth={width} vectorEffect="non-scaling-stroke" />;
}

function position(event: PointerEvent<SVGSVGElement>): InkPoint {
  const area = event.currentTarget.getBoundingClientRect();
  const normal = (value: number, start: number, length: number) =>
    Math.round(Math.max(0, Math.min(1000, (value - start) * 1000 / Math.max(1, length))));
  return [normal(event.clientX, area.left, area.width), normal(event.clientY, area.top, area.height)];
}

export function ClassroomInkCanvas({ surface, drawing, onStroke, overlay = false, color = "navy", label }: {
  surface: InkSurfaceState | null; drawing: boolean; onStroke: (stroke: InkStroke) => Promise<boolean>;
  overlay?: boolean; color?: InkStroke["color"]; label: string;
}) {
  const pointer = useRef<number | null>(null);
  const points = useRef<InkPoint[]>([]);
  const [draft, setDraft] = useState<InkStroke | null>(null);
  const [pending, setPending] = useState<{ surfaceId: string; stroke: InkStroke }[]>([]);

  const cancel = () => {
    pointer.current = null;
    points.current = [];
    setDraft(null);
  };

  return (
    <svg aria-label={label} viewBox="0 0 1000 1000" preserveAspectRatio="none"
      className={overlay ? "absolute inset-0 h-full w-full" : "block h-full min-h-0 w-full"}
      style={{ pointerEvents: overlay ? drawing ? "auto" : "none" : undefined, touchAction: drawing ? "none" : undefined, cursor: drawing ? "crosshair" : undefined }}
      onPointerDown={(event) => {
        if (!surface || !drawing || pointer.current !== null || event.button !== 0) return;
        pointer.current = event.pointerId;
        points.current = [position(event)];
        setDraft({ id: "draft", color, points: points.current });
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!drawing || pointer.current !== event.pointerId) return;
        const next = position(event);
        const previous = points.current.at(-1);
        if (previous && Math.hypot(previous[0] - next[0], previous[1] - next[1]) < 2) return;
        const keep = points.current.length >= 160 ? points.current.filter((_, index) => index % 2 === 0) : points.current;
        points.current = [...keep, next];
        setDraft({ id: "draft", color, points: points.current });
      }}
      onPointerUp={(event) => {
        if (pointer.current !== event.pointerId) return;
        const stroke = { id: crypto.randomUUID(), color, points: points.current };
        cancel();
        if (!drawing || !surface) return;
        setPending((current) => [...current, { surfaceId: surface.id, stroke }]);
        void onStroke(stroke).finally(() => setPending((current) => current.filter((item) => item.stroke.id !== stroke.id)));
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={() => { if (pointer.current !== null) cancel(); }}>
      {surface?.strokes.map((stroke) => <Stroke key={stroke.id} stroke={stroke} width={overlay ? 4 : 3} />)}
      {pending.filter((item) => item.surfaceId === surface?.id && !surface.strokes.some((stroke) => stroke.id === item.stroke.id))
        .map(({ stroke }) => <Stroke key={stroke.id} stroke={stroke} width={overlay ? 4 : 3} />)}
      {draft && drawing ? <Stroke stroke={draft} width={overlay ? 4 : 3} /> : null}
    </svg>
  );
}
