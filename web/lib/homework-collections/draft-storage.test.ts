import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyCollectionConflicts, clearCollectionDraft, collectionDraftKey, readCollectionDraft, restoreCollectionDraft, setCollectionAnswer, writeCollectionDraft, type CollectionDraft, type CollectionResponses } from "./draft-storage";
const parts = new Set(["first", "second"]);
const response = (answers: Record<string,string>): CollectionResponses => ({first:{answers}});
const draft = (base:CollectionResponses, responses:CollectionResponses): CollectionDraft =>
  ({version:1, base, responses, activePartId:"second"});
let store: Map<string,string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal("window", {localStorage:{
    setItem:(key:string,val:string)=>store.set(key,val),
    getItem:(key:string)=>store.get(key)??null,
    removeItem:(key:string)=>store.delete(key),
  }});
});
afterEach(()=>vi.unstubAllGlobals());
describe("graded collection device draft",()=>{
  it("persists immediately and isolates student and homework identifiers",()=>{
    const local = draft({}, response({a:"A real answer"}));
    expect(writeCollectionDraft("student-a","hw-a",local)).toBe(true);
    expect(readCollectionDraft("student-a","hw-a")).toEqual(local);
    expect(readCollectionDraft("student-b","hw-a")).toBeNull();
    expect(readCollectionDraft("student-a","hw-b")).toBeNull();
    clearCollectionDraft("student-a","hw-a");
    expect(readCollectionDraft("student-a","hw-a")).toBeNull();
  });
  it("restores a deliberate cleared answer and new answers after refresh",()=>{
    const base=response({a:"old",b:"unchanged"});
    const next=setCollectionAnswer(setCollectionAnswer(base,"first","a",""),"first","c","new");
    const result=restoreCollectionDraft(base,draft(base,next),parts);
    expect(result.responses).toEqual(response({b:"unchanged",c:"new"}));
    expect(result.dirty).toBe(true);expect(result.conflicts).toEqual([]);
  });
  it("merges non-conflicting edits, preserves server version where both changed",()=>{
    const base=response({a:"base",b:"base",c:"base"});
    const server=response({a:"remote",b:"base",c:"remote",d:"added"});
    const local=response({a:"local",b:"local",c:"base"});
    const result=restoreCollectionDraft(server,draft(base,local),parts);
    expect(result.responses).toEqual(response({a:"remote",b:"local",c:"remote",d:"added"}));
    expect(result.conflicts).toEqual([{partId:"first",answerId:"a",localValue:"local",serverValue:"remote"}]);
    expect(applyCollectionConflicts(result.responses,result.conflicts)).toEqual(response({a:"local",b:"local",c:"remote",d:"added"}));
  });
  it("does not replay an edit already acknowledged before a lost response",()=>{
    const base=response({a:"base"});
    const submitted=response({a:"edited"});
    expect(restoreCollectionDraft(submitted,draft(base,submitted),parts)).toEqual({responses:submitted,conflicts:[],dirty:false});
  });
  it("ignores stale unknown part IDs and corrupt stored JSON",()=>{
    const local=draft({}, {removed:{answers:{a:"old"}}});
    expect(restoreCollectionDraft({},local,parts)).toEqual({responses:{},conflicts:[],dirty:false});
    store.set(collectionDraftKey("student-a","hw-a"),'{"version":1,"base":{},"responses":[],"activePartId":null}');
    expect(readCollectionDraft("student-a","hw-a")).toBeNull();
  });
  it("does not claim safety when storage rejects writes",()=>{
    vi.stubGlobal("window", {localStorage:{setItem(){throw Error("quota");}}});
    expect(writeCollectionDraft("student-a","hw-a",draft({},response({a:"text"})))).toBe(false);
  });
});
