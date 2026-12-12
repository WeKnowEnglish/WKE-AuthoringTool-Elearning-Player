import { describe, expect, it } from 'vitest';
import { createClient, type User } from '@supabase/supabase-js';
import { publishStudioActivity } from '@/lib/studio-activities/publish';
import { createBakeryVocabularyListDocument } from '@/lib/activity-builder/vocabulary-list/document';

describe('revision guard PostgREST transport',()=>{
 for(const expected of ['12345678-1234-4234-8234-123456789abc',null]){
  it(`sends an atomic owner/id/version filter for ${expected===null?'an unversioned row':'a known revision'}`,async()=>{
   const calls:{url:URL;method:string;body:any}[]=[];
   const client=createClient('http://127.0.0.1:54321','synthetic-public-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:async(input,options)=>{
    const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
    const body=JSON.parse(String(options?.body));calls.push({url,method:String(options?.method),body});
    return Response.json({...body,id:'activity-1',created_at:'2026-12-12T00:00:00Z',updated_at:'2026-12-12T01:00:00Z'});
   }}});
   const document=createBakeryVocabularyListDocument();const result=await publishStudioActivity(client,{id:'teacher-a'} as User,{id:'activity-1',format:'vocabulary_list',pack:{},authoring:document,expectedRevision:expected});
   expect(calls).toHaveLength(1);expect(calls[0].method).toBe('PATCH');expect(calls[0].url.searchParams.get('id')).toBe('eq.activity-1');expect(calls[0].url.searchParams.get('teacher_id')).toBe('eq.teacher-a');
   expect(calls[0].url.searchParams.get('source->>studioRevision')).toBe(expected===null?'is.null':`eq.${expected}`);
   expect(result.revision).toBe(calls[0].body.source.studioRevision);expect(result.revision).not.toBe(expected);expect(result.updated_at).toBe('2026-12-12T01:00:00Z');
  });
 }
});
