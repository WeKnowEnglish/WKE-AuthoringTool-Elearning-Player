const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
/** Only the vocabulary workflow can request a class-creation return; never an arbitrary redirect. */
export function vocabularyReturnPath(value: unknown): string | null {
  if(typeof value!=='string'||value.length>400||!value.startsWith('/teacher/activity-builder/vocabulary-lists?'))return null;
  try{const url=new URL(value,'https://internal.invalid');
    if(url.origin!=='https://internal.invalid'||url.pathname!=='/teacher/activity-builder/vocabulary-lists'||url.hash)return null;
    if([...url.searchParams.keys()].some(k=>!['activity','stage'].includes(k))||url.searchParams.getAll('activity').length!==1||url.searchParams.getAll('stage').length!==1)return null;
    const activity=url.searchParams.get('activity');if(!activity||!uuid.test(activity)||url.searchParams.get('stage')!=='use')return null;
    return `/teacher/activity-builder/vocabulary-lists?activity=${activity}&stage=use`;
  }catch{return null;}
}
export function classCreationErrorPath(code:'missing_title'|'create_failed',returnTo:string|null): string {
  const params=new URLSearchParams({error:code});const safe=vocabularyReturnPath(returnTo);if(safe)params.set('returnTo',safe);return `/teacher/classes/new?${params}`;
}
