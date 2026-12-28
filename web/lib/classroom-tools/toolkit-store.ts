/** Teacher-only local adapter for shared classroom tool commands. No network transport. */
import { createEmptyRandomiser, configureRandomiser, rollDice, clearLastRoll, type DicePreset, type RandomiserState } from "@/lib/classroom-tools/dice";
import { createEmptyPickerState, pickStudents, resetPickerCycle, syncPickerRoster, setPickerExcluded, type PickerMode } from "@/lib/classroom-tools/picker";
import { createIdleGlobalTimer, normalizeGlobalTimerState, maybeExpireCountdown, pauseGlobalTimer, resetGlobalTimer, resumeGlobalTimer, setGlobalTimerMode, startGlobalTimer, addGlobalTime } from "@/lib/classroom-tools/timer";
import { createEmptyGroupSet, generateRandomGroups, shuffleUnlockedGroups, saveCurrentAsPrevious, restorePreviousGroups, moveStudentBetweenGroups, renameGroup, setGroupLeader, toggleGroupLock, type GroupSizeMode } from "@/lib/virtual-classroom/tools/groups";

export type ToolkitToolId = "timer" | "picker" | "dice" | "groups" | "board";
export type LocalMember = { id: string; name: string; role: "member" };

function initial() {
  return {
    sticky: false, expanded: false, activeTool: "timer" as ToolkitToolId,
    timer: { ...createIdleGlobalTimer(), visibleToStudents: false },
    picker: createEmptyPickerState([]), randomiser: { ...createEmptyRandomiser(), visibility: "teacher" } as RandomiserState,
    groupSet: createEmptyGroupSet(), members: [] as LocalMember[], pickerDraft: "",
  };
}
export type TeacherToolkitState = ReturnType<typeof initial>;
export type ToolCommand = Record<string, unknown>;

function integer(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}
export function parseLocalMembers(draft: string): LocalMember[] {
  const counts = new Map<string, number>();
  return draft.split(/\r?\n/).map(line => line.trim().slice(0, 80)).filter(Boolean).slice(0, 200).map(name => {
    const count = (counts.get(name) ?? 0) + 1;
    counts.set(name, count);
    // JSON tuple avoids collisions between names containing delimiters.
    return { id: JSON.stringify([name, count]), name: count > 1 ? `${name} (${count})` : name, role: "member" };
  });
}
export function applyLocalRoster(state: TeacherToolkitState): TeacherToolkitState {
  const members = parseLocalMembers(state.pickerDraft);
  const ids = members.map(m => m.id);
  const picker = syncPickerRoster(state.picker, ids);
  const same = state.members.length === members.length && state.members.every((m, i) => m.id === members[i]?.id);
  return { ...state, members, picker, groupSet: same ? state.groupSet : createEmptyGroupSet() };
}
export function localToolCommand(state: TeacherToolkitState, command: ToolCommand, now = Date.now()): TeacherToolkitState {
  const { timer, picker, randomiser, groupSet } = state;
  const timerDuration = integer(command.durationMs, timer.durationMs, 1_000, 120 * 60_000);
  const timerState = maybeExpireCountdown(timer, now);
  const roster = state.members.map(m => m.id).filter(id => !picker.excludedStudentIds.includes(id));
  switch (command.type) {
    case "SET_TIMER_MODE": return command.mode === "countdown" || command.mode === "stopwatch" ? { ...state, timer: setGlobalTimerMode(timerState, command.mode) } : state;
    case "START_TIMER": return { ...state, timer: startGlobalTimer(timerState, now, timerDuration) };
    case "PAUSE_TIMER": return { ...state, timer: pauseGlobalTimer(timerState, now) };
    case "RESUME_TIMER": return { ...state, timer: resumeGlobalTimer(timerState, now) };
    case "RESET_TIMER": return { ...state, timer: resetGlobalTimer(timerState, timerDuration) };
    case "ADD_TIMER_MS": return { ...state, timer: maybeExpireCountdown(addGlobalTime(timerState, integer(command.milliseconds, 0, 0, 60_000)), now) };
    case "SYNC_ROSTER": return { ...state, picker: syncPickerRoster(picker, state.members.map(m => m.id)) };
    case "SET_PICKER_MODE": return ["one", "two", "presenter"].includes(String(command.mode)) ? { ...state, picker: { ...picker, mode: command.mode as PickerMode } } : state;
    case "PICK": return { ...state, picker: pickStudents(picker) };
    case "RESET_PICKER_CYCLE": return { ...state, picker: resetPickerCycle(picker) };
    case "SET_PICKER_EXCLUDED": {
      if (!Array.isArray(command.excludedStudentIds)) return state;
      const excluded = command.excludedStudentIds.filter((id): id is string => typeof id === "string" && picker.availableStudentIds.includes(id));
      return { ...state, picker: setPickerExcluded(picker, excluded), groupSet: createEmptyGroupSet() };
    }
    case "CONFIGURE_DICE": {
      const preset = ["d6", "2d6", "d10", "d20", "custom", "labels"].includes(String(command.preset)) ? command.preset as DicePreset : randomiser.preset;
      return { ...state, randomiser: configureRandomiser(randomiser, {
        preset, sides: integer(command.sides, randomiser.sides, 2, 100),
        labels: Array.isArray(command.labels) ? command.labels.filter((item): item is string => typeof item === "string").map(x => x.slice(0, 120)) : randomiser.labels,
        locked: typeof command.locked === "boolean" ? command.locked : randomiser.locked,
        visibility: "teacher",
      }) };
    }
    case "ROLL_DICE": return { ...state, randomiser: rollDice(randomiser, { nowMs: now }) };
    case "CLEAR_DICE": return { ...state, randomiser: clearLastRoll(randomiser) };
    case "GENERATE_GROUPS": {
      if (!["pairs", "3", "4", "5", "n_groups"].includes(String(command.sizeMode))) return state;
      const generated = generateRandomGroups({ studentIds: roster, sizeMode: command.sizeMode as GroupSizeMode, targetGroupCount: command.sizeMode === "n_groups" ? integer(command.targetGroupCount, 2, 2, 12) : null });
      return { ...state, groupSet: { ...generated, previousGroups: groupSet.groups.length ? groupSet.groups : groupSet.previousGroups } };
    }
    case "SHUFFLE_GROUPS": return { ...state, groupSet: shuffleUnlockedGroups(groupSet, roster) };
    case "SAVE_GROUPS": return { ...state, groupSet: saveCurrentAsPrevious(groupSet) };
    case "RESTORE_GROUPS": return { ...state, groupSet: restorePreviousGroups(groupSet) };
    case "MOVE_STUDENT": return { ...state, groupSet: moveStudentBetweenGroups(groupSet, String(command.studentId), String(command.toGroupId)) };
    case "RENAME_GROUP": return { ...state, groupSet: renameGroup(groupSet, String(command.groupId), String(command.name).slice(0, 80)) };
    case "SET_GROUP_LEADER": return { ...state, groupSet: setGroupLeader(groupSet, String(command.groupId), String(command.leaderId)) };
    case "TOGGLE_GROUP_LOCK": return { ...state, groupSet: toggleGroupLock(groupSet, String(command.groupId)) };
    default: return state;
  }
}

/** The authenticated teacher owns this instance; learner names/labels/board are memory-only.
 * Old unscoped browser keys are intentionally not hydrated or migrated. */
export function createTeacherToolkitStore(ownerId: string) {
  const listeners = new Set<() => void>();
  const initialState = initial();
  const storageKey = `wke.teacher.toolkit.v3.timer.${encodeURIComponent(ownerId)}`;
  let state = initialState;
  let hydrated = false;
  function hydrate() {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    try {
      const timer = normalizeGlobalTimerState(JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null"));
      if (timer) state = { ...state, timer: { ...maybeExpireCountdown(timer, Date.now()), visibleToStudents: false } };
    } catch { /* browser storage unavailable */ }
  }
  function patch(partial: Partial<TeacherToolkitState>) {
    hydrate();
    const previousTimer = state.timer;
    state = { ...state, ...partial };
    if (previousTimer !== state.timer && typeof window !== "undefined") {
      try { window.sessionStorage.setItem(storageKey, JSON.stringify(state.timer)); } catch { /* local only */ }
    }
    for (const listener of listeners) listener();
  }
  return {
    subscribe(listener: () => void) { hydrate(); listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot() { hydrate(); return state; },
    getServerSnapshot() { return initialState; },
    selectTool(activeTool: ToolkitToolId) { patch({ activeTool }); },
    openTool(activeTool: ToolkitToolId) { patch({ sticky: true, expanded: true, activeTool }); },
    minimize() { patch({ sticky: true, expanded: false }); },
    expand() { patch({ sticky: true, expanded: true }); },
    dismiss() { patch({ sticky: false, expanded: false }); },
    setPickerDraft(pickerDraft: string) { patch({ pickerDraft }); },
    applyPickerBank() { hydrate(); patch(applyLocalRoster(state)); },
    clearNames() { patch({ members: [], pickerDraft: "", picker: createEmptyPickerState([]), groupSet: createEmptyGroupSet() }); },
    tickTimer(now = Date.now()) { hydrate(); const timer = maybeExpireCountdown(state.timer, now); if (timer !== state.timer) patch({ timer }); },
    async command(command: ToolCommand) { hydrate(); patch(localToolCommand(state, command)); },
  };
}
export type TeacherToolkitStore = ReturnType<typeof createTeacherToolkitStore>;
