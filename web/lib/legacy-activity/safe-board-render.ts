import type { BoardBackground, SerializedBoardDocument, WhiteboardElement } from "@/lib/whiteboard/domain";

function record(value:unknown):Record<string,unknown> | null {return value && typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:null}
function n(value:unknown,fallback=0,min=-5000,max=5000){return typeof value==="number"&&Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback}
function str(value:unknown,max=1000){return typeof value==="string"?value.slice(0,max):""}
function color(value:unknown,fallback="#0f172a"){return typeof value==="string"&&/^(?:#[a-f0-9]{3,8}|transparent|none)$/i.test(value)?value:fallback}
function image(value:unknown){return typeof value==="string"&&value.length<1_800_000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)?value:null}

/** Saved JSON stays intact in the archive; sanitize only the raster/SVG render derivative. */
export function safeArchivedBoard(raw:unknown,rawBackground:unknown):{document:SerializedBoardDocument;background:BoardBackground|null}|null {
  const doc=record(raw);
  if(!doc||!Array.isArray(doc.elements))return null;
  const safeElements=(items:unknown[])=>items.slice(0,1000).flatMap((item,i):WhiteboardElement[]=>{
    const e=record(item);if(!e)return [];
    const base={id:str(e.id,80)||String(i),createdBy:"",createdAt:0};
    if(e.type==="stroke"&&Array.isArray(e.points)){
      const points=e.points.slice(0,4000).flatMap(p=>{const v=record(p);return v&&typeof v.x==="number"&&Number.isFinite(v.x)&&typeof v.y==="number"&&Number.isFinite(v.y)?[{x:n(v.x),y:n(v.y)}]:[]});
      if(!points.length)return [];
      return [{...base,type:"stroke",points,color:color(e.color),width:n(e.width,3,1,80),opacity:n(e.opacity,1,0,1),strokeKind:e.strokeKind==="highlight"?"highlight":undefined}];
    }
    if(e.type==="text")return [{...base,type:"text",x:n(e.x),y:n(e.y),width:n(e.width,200,0,5000),text:str(e.text,5000),fontSize:n(e.fontSize,20,4,200),color:color(e.color)}];
    if(e.type==="shape"&&(e.shape==="rect"||e.shape==="ellipse"||e.shape==="line"))return [{...base,type:"shape",shape:e.shape,x:n(e.x),y:n(e.y),width:n(e.width),height:n(e.height),stroke:color(e.stroke),fill:color(e.fill,"none"),strokeWidth:n(e.strokeWidth,2,0,80),opacity:n(e.opacity,1,0,1)}];
    if(e.type==="stamp")return [{...base,type:"stamp",stampId:str(e.stampId,80),label:str(e.label,100),x:n(e.x),y:n(e.y),size:n(e.size,80,1,1000)}];
    if(e.type==="image"){
      const url=image(e.url);if(!url)return [];
      return [{...base,type:"image",url,x:n(e.x),y:n(e.y),width:n(e.width,100,0,5000),height:n(e.height,100,0,5000),alt:str(e.alt,100)}];
    }
    return [];
  });
  const elements=safeElements(doc.elements);
  const bg=record(rawBackground);const url=image(bg?.url);
  return {document:{id:"saved",ownerType:"student",ownerId:"",status:"SUBMITTED",revision:n(doc.revision,0,0,100000),elements,zOrder:elements.map(e=>e.id),annotations:safeElements(Array.isArray(doc.annotations)?doc.annotations:[])},
    background:url?{assetId:null,url,fit:bg?.fit==="cover"?"cover":"contain",opacity:n(bg?.opacity,1,0,1)}:null};
}
