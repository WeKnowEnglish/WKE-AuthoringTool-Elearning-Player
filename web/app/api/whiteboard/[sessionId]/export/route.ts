import { NextResponse } from "next/server";
import { loadLegacyArchive } from "@/lib/legacy-activity/archive";
import { safeArchivedBoard } from "@/lib/legacy-activity/safe-board-render";
import { boardToSvgString } from "@/lib/whiteboard/svg-export";
import { renderBoardPng } from "@/lib/whiteboard/server/render-preview";

/** Saved snapshot first. An existing active compatibility room may export an unsaved draft before retirement. */
export async function GET(request:Request,context:{params:Promise<{sessionId:string}>}){
  const {sessionId}=await context.params;
  const url=new URL(request.url);
  const boardId=url.searchParams.get("boardId");
  const format=url.searchParams.get("format")==="svg"?"svg":"png";
  if(!boardId||boardId.length>200)return NextResponse.json({error:"A saved board is required."},{status:400});
  const archive=await loadLegacyArchive({kind:"whiteboard",id:sessionId,boardId,forceArchive:true});
  if(archive.kind!=="archive")return NextResponse.json({error:"Saved board not available."},{status:archive.kind==="sign-in"?401:archive.kind==="unavailable"?503:404});
  const row=archive.rows[0];
  let source="saved";
  let snapshot:unknown=row?.board_id===boardId?row.document_json:undefined;
  let background=archive.background;
  if(!snapshot){
    const {readOldLiveWhiteboardDraft}=await import("@/lib/whiteboard/server/legacy-draft-export");
    const draft=await readOldLiveWhiteboardDraft(sessionId,boardId).catch(()=>null);
    if(draft){ snapshot=draft.document;background=draft.background;source="live-draft"; }
  }
  if(!snapshot)return NextResponse.json({error:"No saved submission for this board. Retired or inaccessible drafts are not exportable here."},{status:404});
  const saved=safeArchivedBoard(snapshot,background);
  if(!saved)return NextResponse.json({error:"The saved board cannot be rendered. Download its original JSON snapshot instead."},{status:422});
  const headers={"Cache-Control":"private, no-store","Content-Disposition":`attachment; filename="${source}-board.${format}"`,"X-Content-Type-Options":"nosniff"};
  if(format==="svg")return new NextResponse(boardToSvgString({elements:saved.document.elements,annotations:saved.document.annotations,background:saved.background}),{headers:{...headers,"Content-Type":"image/svg+xml","Content-Security-Policy":"default-src 'none'; img-src data:"}});
  try {
    const png=await renderBoardPng({...saved,maxWidth:1600});
    return new NextResponse(new Uint8Array(png),{headers:{...headers,"Content-Type":"image/png"}});
  }catch{return NextResponse.json({error:"Could not render this saved board."},{status:422})}
}
