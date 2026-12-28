"use client";

import { useRef, useState } from "react";
import { ToolkitPanel } from "@/components/classroom-tools/ToolkitPanel";
import type { DicePreset, RandomiserState } from "@/lib/classroom-tools/dice";

type Props = {
  busy: boolean;
  localOnly?: boolean;
  role: "host" | "member";
  onCommand: (command: Record<string, unknown>) => Promise<void>;
  randomiser?: RandomiserState | null;
};


const PRESETS: { id: DicePreset; label: string }[] = [
  { id: "d6", label: "1d6" },
  { id: "2d6", label: "2d6" },
  { id: "d10", label: "d10" },
  { id: "d20", label: "d20" },
  { id: "custom", label: "Custom" },
  { id: "labels", label: "Labels" },
];

export function DicePanelContent({
  busy,
  role,
  onCommand,
  randomiser,
  localOnly = false,
}: Omit<Props, "randomiser"> & { randomiser: RandomiserState }) {
  const [sides, setSides] = useState(randomiser.preset === "custom" ? randomiser.sides : 8);
  const [labelText, setLabelText] = useState(randomiser.preset === "labels" ? randomiser.labels.join(", ") : "cat, dog, bird, fish");
  const configurationQueue = useRef<Promise<void>>(Promise.resolve());
  const queueConfiguration = (command: Record<string, unknown>) => {
    const next = configurationQueue.current
      .catch(() => undefined)
      .then(() => onCommand(command));
    configurationQueue.current = next;
    return next;
  };
  const rollAfterConfiguration = async () => {
    try { await configurationQueue.current; await onCommand({ type: "ROLL_DICE" }); } catch { /* The native command handler reports failures. */ }
  };

  const canSeeRoll =
    role === "host" ||
    !randomiser.lastRoll ||
    randomiser.lastRoll.visibility === "class";

  return (
    <ToolkitPanel>
      <div>
        <h2 className="text-base font-semibold text-slate-900">Dice</h2>
        <p className="text-xs text-slate-500">{localOnly ? "Roll an ordinary or labelled die on this device." : "Session randomiser · choose whether to display the result to students"}</p>
      </div>

      {role === "host" && (
        <>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={randomiser.preset === p.id}
                disabled={busy}
                className={`rounded px-2 py-1 text-xs font-bold ${
                  randomiser.preset === p.id ? "bg-sky-800 text-white" : "bg-slate-100"
                }`}
                onClick={() => {
                  if (p.id === "custom") {
                    void queueConfiguration({ type: "CONFIGURE_DICE", preset: "custom", sides });
                  } else if (p.id === "labels") {
                    void queueConfiguration({
                      type: "CONFIGURE_DICE",
                      preset: "labels",
                      labels: labelText.split(",").map((s) => s.trim()),
                    });
                  } else {
                    void queueConfiguration({ type: "CONFIGURE_DICE", preset: p.id });
                  }
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {randomiser.preset === "custom" && (
            <label className="block text-xs font-semibold text-slate-700">
              Sides
              <input
                type="number"
                min={2}
                max={100}
                value={sides}
                onChange={(e) => setSides(Number(e.target.value) || 2)}
                onBlur={() =>
                  void queueConfiguration({ type: "CONFIGURE_DICE", preset: "custom", sides })
                }
                className="mt-1 w-20 rounded border border-slate-300 px-2 py-1"
              />
            </label>
          )}

          {randomiser.preset === "labels" && (
            <label className="block text-xs font-semibold text-slate-700">
              Labels (comma-separated)
              <input
                value={labelText}
                onChange={(e) => setLabelText(e.target.value)}
                onBlur={() =>
                  void queueConfiguration({
                    type: "CONFIGURE_DICE",
                    preset: "labels",
                    labels: labelText.split(",").map((s) => s.trim()),
                  })
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
              />
            </label>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || randomiser.locked || (randomiser.preset === "labels" && randomiser.labels.length === 0)} className="rounded-lg bg-sky-800 px-3 py-2 text-sm font-bold text-white"
              onClick={() => void rollAfterConfiguration()}
            >
              Roll
            </button>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-slate-200 px-3 py-2 text-sm font-bold"
              onClick={() => void onCommand({ type: "CLEAR_DICE" })}
            >
              Clear
            </button>
            {!localOnly && <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold"
              onClick={() =>
                void onCommand({
                  type: "CONFIGURE_DICE",
                  visibility: randomiser.visibility === "class" ? "teacher" : "class",
                })
              }
            >
              {randomiser.visibility === "class" ? "Public" : "Teacher only"}
            </button>}
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold"
              onClick={() =>
                void onCommand({
                  type: "CONFIGURE_DICE",
                  locked: !randomiser.locked,
                })
              }
            >
              {randomiser.locked ? "Unlock" : "Lock"}
            </button>
          </div>
        </>
      )}

      {canSeeRoll && randomiser.lastRoll && (
        <div role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Result</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">
            {randomiser.lastRoll.labels.join(" · ")}
          </p>
          {randomiser.lastRoll.values.length > 1 && (
            <p className="text-sm text-slate-600">Total {randomiser.lastRoll.total}</p>
          )}
        </div>
      )}

      {!canSeeRoll && randomiser.lastRoll && (
        <p className="text-xs text-slate-500">Teacher rolled privately.</p>
      )}

      {role === "host" && randomiser.history.length > 0 && (
        <ul className="max-h-20 space-y-0.5 overflow-y-auto text-xs text-slate-600">
          {randomiser.history.slice(0, 6).map((h, i) => (
            <li key={`${h.at}-${i}`}>
              {h.labels.join(", ")}
              {h.visibility === "teacher" ? " (private)" : ""}
            </li>
          ))}
        </ul>
      )}
    </ToolkitPanel>
  );
}
