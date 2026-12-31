import "server-only";
import { NextResponse } from "next/server";
export function discussionReply(body: Record<string, unknown>,status=200) {
  return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Vary":"Cookie"}});
}
export async function readDiscussionJson(request: Request): Promise<{ok:true;value:unknown}|{ok:false;status:number}> {
  if (request.headers.get("content-type")?.toLowerCase().split(";")[0]?.trim() !== "application/json") return {ok:false,status:415};
  if (Number(request.headers.get("content-length")) > 4096) return {ok:false,status:413};
  try {
    const reader=request.body?.getReader();
    if(!reader)return {ok:false,status:400};
    const decoder=new TextDecoder("utf-8",{fatal:true});
    let bytes=0,raw="";
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>4096){await reader.cancel();return {ok:false,status:413};}
      raw+=decoder.decode(value,{stream:true});
    }
    return {ok:true,value:JSON.parse(raw+decoder.decode())};
  }catch{return {ok:false,status:400};}
}
