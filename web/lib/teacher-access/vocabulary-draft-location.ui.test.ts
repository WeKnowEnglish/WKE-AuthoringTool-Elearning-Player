// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { useVocabularyDraftLocation } from "@/components/teacher/beta/useVocabularyDraftLocation";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function Probe({ id, enabled }: { id: string | null; enabled: boolean }) { useVocabularyDraftLocation(id, enabled);return null; }
afterEach(() => window.history.replaceState(null, "", "/"));
describe("recoverable vocabulary URLs", () => {
 it("preserves the router state and unrelated context while bookmarking the acknowledged activity", async () => {
  window.history.replaceState({router:'preserved'},'', '/teacher/activity-builder/vocabulary-lists?course=example#words');const node=document.createElement('div'),root=createRoot(node);await act(async()=>root.render(createElement(Probe,{id:'saved-list',enabled:true})));expect(window.location.search).toBe('?course=example&activity=saved-list');expect(window.location.hash).toBe('#words');expect(window.history.state).toEqual({router:'preserved'});await act(async()=>root.render(createElement(Probe,{id:'another-list',enabled:true})));expect(new URL(window.location.href).searchParams.get('activity')).toBe('another-list');await act(async()=>root.render(createElement(Probe,{id:null,enabled:true})));expect(window.location.search).toBe('?course=example');await act(async()=>root.unmount());
 });
 it("does not alter an embedded or trusted editor URL", async()=>{window.history.replaceState(null,'','/teacher/activity-builder/vocabulary-lists?activity=original');const root=createRoot(document.createElement('div'));await act(async()=>root.render(createElement(Probe,{id:'different',enabled:false})));expect(window.location.search).toBe('?activity=original');await act(async()=>root.unmount());});
});
