// Browser acceptance boundary only. Production API/RLS are exercised by Vitest.
// No accounts, emails, Daily rooms, hosted database, or external requests.
export function createTrialLocalFixture(sessionId) {
  let state='waiting', invitation='a'.repeat(43), seat=null;
  const reset=()=>{state='waiting';seat=null;invitation='a'.repeat(43);};
  const leases=()=>seat?[{id:seat.id,parent_email:seat.email,revoked_at:null}]:[];
  return { reset, async handle({req,res,url,body,identity,host,send,snapshot,setSnapshot}) {
    if(url.pathname==='/api/admin/trial-classroom') {
      if(!host){send({error:'Trial host required'},403);return true;}
      if(req.method==='GET'){send({trials:[{session_id:sessionId,state,expires_at:new Date(Date.now()+1800000).toISOString(),qa:true,media_cleanup_pending:false,native_trial_leases:leases(),native_trial_events:[]}]});return true;}
      if(body.action==='create'){reset();send({sessionId});return true;}
      if(body.action==='invitation'||body.action==='reissue'){
        if(body.action==='reissue'){seat=null;invitation='b'.repeat(43);}
        send({ok:true,invitationPath:`/trial/${sessionId}#invite=${invitation}`});return true;
      }
      if(body.action==='start')state='live';
      if(body.action==='end'){state='ended';setSnapshot({...snapshot,status:'ended'});}
      send({ok:true});return true;
    }
    if(url.pathname.startsWith('/api/trial-classroom/')) {
      if(req.method==='POST') {
        if(body.action==='prepare'){res.setHeader('set-cookie','fixture_prepared=yes; Path=/; HttpOnly; SameSite=Strict');send({ok:true});return true;}
        if(body.action==='cta'){send({ok:true});return true;}
        if(body.action==='admit') {
          if(body.invitation!==invitation || state==='ended' || seat&&seat.id!==identity){send({error:'The family seat is already in use or this invitation has ended.'},403);return true;}
          if(!seat)seat={id:'trial-family',email:body.email};
          res.setHeader('set-cookie','fixture_id=trial-family; Path=/; HttpOnly; SameSite=Strict');send({ok:true});return true;
        }
      }
      if(!host&&(!seat||identity!==seat.id)){send({error:'Join first'},403);return true;}
      if(state==='ended'||snapshot.status==='ended'){send({state:'ended'},410);return true;}
      send({state,role:host?'host':'member',userId:identity,snapshot:state==='live'||host?snapshot:null,
        participants:[{userId:'teacher',displayName:'Teacher',role:'teacher',status:'active',handRaised:false},
          ...(seat?[{userId:seat.id,displayName:'Trial family',role:'student',status:'active',handRaised:false}]:[])]});return true;
    }
    if(url.pathname.startsWith('/api/virtual-classroom/')||url.pathname==='/api/classroom-resources') {
      if(!host&&(!seat||identity!==seat.id||state!=='live')){send({error:'Trial admission required'},403);return true;}
    }
    return false;
  }};
}
