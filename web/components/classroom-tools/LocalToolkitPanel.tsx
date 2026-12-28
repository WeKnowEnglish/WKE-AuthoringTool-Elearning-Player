"use client";
import { useEffect } from "react";
import { useTeacherToolkit, useTeacherToolkitState } from "./TeacherToolkitProvider";
import { GlobalTimerPanelContent } from "@/components/virtual-classroom/GlobalTimerPanel";
import { DicePanelContent } from "@/components/virtual-classroom/DicePanel";
import { StudentPickerPanelContent } from "@/components/virtual-classroom/StudentPickerPanel";
import { GroupMakerPanelContent } from "@/components/virtual-classroom/GroupMakerPanel";
import { ScratchBoardToolPanel } from "./ScratchBoardToolPanel";
import { ToolkitPanel } from "./ToolkitPanel";

function LocalRoster() {
  const { store } = useTeacherToolkit();
  const { pickerDraft, members } = useTeacherToolkitState();
  return <ToolkitPanel>
    <label className="block text-sm font-semibold">Temporary name list
      <textarea rows={4} placeholder={"Alex\nBai\nChi"} value={pickerDraft} onChange={e=>store.setPickerDraft(e.target.value)} className="mt-2 block w-full rounded border px-3 py-2" />
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="bg-teal-700 font-bold" onClick={store.applyPickerBank}>Use names</button>
      <button type="button" onClick={store.clearNames}>Clear names</button>
      <span role="status" className="text-sm text-slate-500">{members.length} loaded</span>
    </div>
    <p className="text-xs text-slate-500">Use first names or nicknames. This list stays in this teacher workspace until you leave or refresh; it is not shared or stored.</p>
  </ToolkitPanel>;
}

/** Local adapter for the exact timer/picker/dice/group UI used by the live room. */
export default function LocalToolkitPanel() {
  const { store, boardRef } = useTeacherToolkit();
  const state = useTeacherToolkitState();
  const onCommand = store.command;
  useEffect(() => {
    if (state.timer.status !== "running") return;
    const t = window.setInterval(() => store.tickTimer(), 250);
    return () => window.clearInterval(t);
  }, [state.timer.status, store]);
  switch(state.activeTool) {
    case "timer": return <GlobalTimerPanelContent timer={state.timer} busy={false} onCommand={onCommand} localOnly />;
    case "dice": return <DicePanelContent role="host" randomiser={state.randomiser} busy={false} onCommand={onCommand} localOnly />;
    case "picker": return <div className="space-y-3"><LocalRoster/><StudentPickerPanelContent sessionId="local" members={state.members} picker={state.picker} busy={false} onCommand={onCommand} localOnly/></div>;
    case "groups": return <div className="space-y-3"><LocalRoster/><GroupMakerPanelContent sessionId="local" members={state.members} groupSet={state.groupSet} busy={false} onCommand={onCommand} localOnly hasWhiteboardActivity={false} hasDocumentActivity={false} hasWordCardsActivity={false}/></div>;
    case "board": return <ScratchBoardToolPanel memoryRef={boardRef} />;
  }
}
