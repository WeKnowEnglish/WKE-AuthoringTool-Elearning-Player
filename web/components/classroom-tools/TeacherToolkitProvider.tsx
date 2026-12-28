"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode, type RefObject, useRef } from "react";
import { createTeacherToolkitStore, type TeacherToolkitStore } from "@/lib/classroom-tools/toolkit-store";
import type { ScratchStroke } from "./ScratchBoardToolPanel";

type ToolkitContextValue = { store: TeacherToolkitStore; boardRef: RefObject<ScratchStroke[]> };
const ToolkitContext = createContext<ToolkitContextValue | null>(null);

/** Key on authenticated identity; a changed account has no previous roster, results or board. */
function OwnerToolkitProvider({ ownerId, children }: { ownerId: string; children: ReactNode }) {
  const [store] = useState(() => createTeacherToolkitStore(ownerId));
  const boardRef = useRef<ScratchStroke[]>([]);
  return <ToolkitContext.Provider value={{ store, boardRef }}>{children}</ToolkitContext.Provider>;
}
export function TeacherToolkitProvider({ ownerId, children }: { ownerId: string; children: ReactNode }) {
  return <OwnerToolkitProvider key={ownerId} ownerId={ownerId}>{children}</OwnerToolkitProvider>;
}
export function useTeacherToolkit() {
  const context = useContext(ToolkitContext);
  if (!context) throw new Error("Teacher toolkit requires authenticated teacher workspace.");
  return context;
}
export function useTeacherToolkitState() {
  const { store } = useTeacherToolkit();
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}
