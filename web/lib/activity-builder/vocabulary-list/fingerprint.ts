import type { VocabularyListDocument } from "./types";
/** Content identity only, never a permission or ownership assertion. */
export async function vocabularyFingerprint(document: VocabularyListDocument): Promise<string> {
  const canonical=JSON.stringify({version:document.version,kind:document.kind,id:document.id,name:document.name,cefr:document.cefr??null,entries:document.entries.map(entry=>Object.fromEntries(Object.entries(entry).sort(([a],[b])=>a.localeCompare(b))))});
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
