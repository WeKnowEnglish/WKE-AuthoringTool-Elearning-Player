import { describe, expect, it } from "vitest";
import { createTeacherToolkitStore, parseLocalMembers, applyLocalRoster, localToolCommand } from "./toolkit-store";

describe("local teacher tool adapter", () => {
  it("uses the timer domain commands and never enables live visibility", async () => {
    const store = createTeacherToolkitStore("a");
    let state = store.getSnapshot();
    state = localToolCommand(state, {type:"START_TIMER",durationMs:30_000}, 1000);
    expect(state.timer.durationMs).toBe(30000);
    state = localToolCommand(state,{type:"PAUSE_TIMER"},5000);
    expect(state.timer.status).toBe("paused");
    state = localToolCommand(state,{type:"RESUME_TIMER"},15000);
    expect(state.timer.accumulatedPausedMs).toBe(10000);
    state = localToolCommand(state,{type:"ADD_TIMER_MS",milliseconds:15000},16000);
    expect(state.timer.durationMs).toBe(45000);
    state = localToolCommand(state,{type:"SET_TIMER_VISIBLE",visibleToStudents:true});
    expect(state.timer.visibleToStudents).toBe(false);
    state = localToolCommand(state,{type:"RESET_TIMER",durationMs:60000});
    expect(state.timer.status).toBe("idle");
  });
  it("keeps duplicate names distinct and caps temporary lists", () => {
    const members = parseLocalMembers("Alex\nAlex\n\nBai");
    expect(members.length).toBe(3);
    expect(new Set(members.map(m=>m.id)).size).toBe(3);
    expect(parseLocalMembers(Array.from({length:300},()=> "Student").join("\n"))).toHaveLength(200);
  });
  it("supports no-repeat selection, exclusions, two picks and reset", async () => {
    const store = createTeacherToolkitStore("a");
    store.setPickerDraft("Alex\nAlex\nBai");
    store.applyPickerBank();
    let state = store.getSnapshot();
    const excludedId = state.members[2]!.id;
    state = localToolCommand(state,{type:"SET_PICKER_EXCLUDED",excludedStudentIds:[excludedId]});
    state = localToolCommand(state,{type:"SET_PICKER_MODE",mode:"two"});
    state = localToolCommand(state,{type:"PICK"});
    expect(state.picker.currentStudentIds).toHaveLength(2);
    expect(state.picker.currentStudentIds).not.toContain(excludedId);
    const firstCycle=state.picker.cycleNumber;
    state = localToolCommand(state,{type:"PICK"});
    expect(state.picker.cycleNumber).toBe(firstCycle+1);
    state = localToolCommand(state,{type:"SET_PICKER_EXCLUDED",excludedStudentIds:state.members.map(m=>m.id)});
    state = localToolCommand(state,{type:"PICK"});
    expect(state.picker.currentStudentIds).toHaveLength(0);
  });
  it("supports bounded custom dice, labelled dice, lock and clear", async () => {
    const store = createTeacherToolkitStore("a");
    let state = localToolCommand(store.getSnapshot(),{type:"CONFIGURE_DICE",preset:"custom",sides:999});
    expect(state.randomiser.sides).toBe(100);
    state = localToolCommand(state,{type:"ROLL_DICE"});
    expect(state.randomiser.lastRoll?.total).toBeGreaterThanOrEqual(1);
    expect(state.randomiser.lastRoll?.total).toBeLessThanOrEqual(100);
    state = localToolCommand(state,{type:"CONFIGURE_DICE",preset:"labels",labels:["cat","dog"]});
    state = localToolCommand(state,{type:"ROLL_DICE"});
    expect(["cat","dog"]).toContain(state.randomiser.lastRoll?.labels[0]);
    state = localToolCommand(state,{type:"CONFIGURE_DICE",locked:true});
    const last=state.randomiser.lastRoll;
    expect(localToolCommand(state,{type:"ROLL_DICE"}).randomiser.lastRoll).toBe(last);
    expect(localToolCommand(state,{type:"CLEAR_DICE"}).randomiser.lastRoll).toBeNull();
    expect(state.randomiser.visibility).toBe("teacher");
  });
  it("groups only eligible names and clears stale groups when roster changes", () => {
    const store = createTeacherToolkitStore("a");
    store.setPickerDraft("Alex\nBai\nChi\nDan");
    store.applyPickerBank();
    let state=store.getSnapshot();
    const excluded=state.members[3]!.id;
    state=localToolCommand(state,{type:"SET_PICKER_EXCLUDED",excludedStudentIds:[excluded]});
    state=localToolCommand(state,{type:"GENERATE_GROUPS",sizeMode:"pairs"});
    expect(state.groupSet.groups.flatMap(g=>g.memberIds)).toHaveLength(3);
    expect(state.groupSet.groups.flatMap(g=>g.memberIds)).not.toContain(excluded);
    expect(applyLocalRoster({...state,pickerDraft:"New learner"}).groupSet.groups).toEqual([]);
  });
  it("isolates route-persistent memory by teacher, and clears private names", async () => {
    const one=createTeacherToolkitStore("teacher-a");
    const two=createTeacherToolkitStore("teacher-b");
    one.setPickerDraft("Private name"); one.applyPickerBank(); one.openTool("picker");
    await one.command({type:"PICK"});
    expect(two.getSnapshot().members).toEqual([]);
    expect(two.getSnapshot().sticky).toBe(false);
    one.clearNames();
    expect(one.getSnapshot().pickerDraft).toBe("");
    expect(one.getSnapshot().picker.history).toEqual([]);
  });
});
