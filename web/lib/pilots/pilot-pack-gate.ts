/**
 * Decides what a games pilot page (/pilots/games-*) shows while a real teacher /
 * library activity (?activity=) or Studio inbox pack (?inbox=) is requested.
 *
 * When a real pack is requested the built-in bakery sample must never mount: not while
 * loading, not for the render between "fetch finished" and "pack applied", and not when the
 * fetch fails. Mounting it even briefly starts the sample's TTS (bakery audio bleed).
 * Sample / file-import controls are only for the bare pilot URL.
 */

export type PilotPackView = "loading" | "player" | "error";

export type PilotPackGateInput = {
  /** True when the URL carries ?activity= or ?inbox=. */
  remoteRequested: boolean;
  /** Fetch still in flight. */
  remoteLoading: boolean;
  /** The remote pack was parsed and is the pack currently in state. */
  remoteApplied: boolean;
  /** Fetch or parse error message, if any. */
  remoteError: string | null;
};

export type PilotPackGate = {
  view: PilotPackView;
  /** Show "Bakery quick check", "Reset quiz", "Choose file", drop zone, etc. */
  showSampleControls: boolean;
};

export function resolvePilotPackGate(input: PilotPackGateInput): PilotPackGate {
  if (!input.remoteRequested) {
    return { view: "player", showSampleControls: true };
  }
  if (input.remoteApplied) {
    return { view: "player", showSampleControls: false };
  }
  if (input.remoteLoading || !input.remoteError) {
    return { view: "loading", showSampleControls: false };
  }
  return { view: "error", showSampleControls: false };
}

/** True when the search params ask for a real pack instead of the built-in sample. */
export function hasRemotePackQuery(
  params: { get(name: string): string | null } | null | undefined,
): boolean {
  if (!params) return false;
  return Boolean(params.get("activity")?.trim() || params.get("inbox")?.trim());
}
