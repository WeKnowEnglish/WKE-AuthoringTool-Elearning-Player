import {expect,it,vi} from 'vitest';
import {excludeTemporaryResources,resourceVisibleInTrial} from './scope';
type Result<T>={data:T|null;error:{code:string;message:string}|null};
it('normal library keeps a successful filtered result regardless of the feature flag',async()=>{
  const filtered=vi.fn(async()=>({data:[{id:'normal'}],error:null}));
  const raw=vi.fn(async()=>({data:[{id:'normal'},{id:'private'}],error:null}));
  expect(await excludeTemporaryResources(filtered,raw)).toEqual({data:[{id:'normal'}],error:null});
  expect(raw).not.toHaveBeenCalled();
});
it('supports a disabled unmigrated deployment only on actual undefined trial scope column',async()=>{
  const raw=vi.fn(async()=>({data:[{id:'normal'}],error:null}));
  const filtered=()=>Promise.resolve({data:null,error:{code:'42703',message:'column classroom_resources.trial_session_id does not exist'}});
  expect(await excludeTemporaryResources<Result<{id:string}[]>>(filtered,raw)).toEqual({data:[{id:'normal'}],error:null});
  expect(raw).toHaveBeenCalledOnce();
});
it('fails closed on permission, connection, schema cache and unrelated undefined-column errors',async()=>{
  const raw=vi.fn(async()=>({data:['private'],error:null}));
  for(const error of [{code:'42501',message:'permission denied trial_session_id'},{code:'PGRST204',message:'trial_session_id in schema cache'},{code:'42703',message:'column teacher_id missing'},{code:'08006',message:'network unavailable'}]) {
    expect(await excludeTemporaryResources<Result<string[]>>(()=>Promise.resolve({data:null,error}),raw)).toEqual({data:null,error});
  }
  expect(raw).not.toHaveBeenCalled();
});
it('only exposes previous teacher originals to hosts, not stale trial copies',()=>{
  const old={trial_session_id:'trial',trial_generation:1};
  const next={trial_session_id:'trial',trial_generation:2};
  expect(resourceVisibleInTrial(old,'trial',2,true)).toBe(false);
  expect(resourceVisibleInTrial(old,'trial',2,false)).toBe(false);
  expect(resourceVisibleInTrial(next,'trial',2,false)).toBe(true);
  expect(resourceVisibleInTrial({trial_session_id:null,trial_generation:null},'trial',2,true)).toBe(true);
  expect(resourceVisibleInTrial({trial_session_id:null,trial_generation:null},'trial',2,false)).toBe(false);
});
