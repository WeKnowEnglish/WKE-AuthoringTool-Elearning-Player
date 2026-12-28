import { NextResponse } from "next/server";
import { loadLegacyArchive,parseArchivePage,type LegacyActivityKind } from "@/lib/legacy-activity/archive";
export async function GET(request:Request,context:{params:Promise<{kind:string;id:string}>}){
  const {kind,id}=await context.params;
  if(!["document","word_cards","whiteboard"].includes(kind))return NextResponse.json({error:"Unavailable"},{status:404});
  const result=await loadLegacyArchive({kind:kind as LegacyActivityKind,id,page:parseArchivePage(new URL(request.url).searchParams.get("page")),forceArchive:true});
  if(result.kind!=="archive")return NextResponse.json({error:"Saved work is not available."},{status:result.kind==="sign-in"?401:result.kind==="unavailable"?503:404});
  return NextResponse.json(result,{headers:{"Cache-Control":"private, no-store","Content-Disposition":`attachment; filename="saved-${kind}-page-${result.page}.json"`,"X-Content-Type-Options":"nosniff"}});
}
