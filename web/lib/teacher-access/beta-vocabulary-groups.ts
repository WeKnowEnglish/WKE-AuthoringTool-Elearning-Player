import type { StudioActivitySummary } from "@/lib/studio-activities/load";
export type BetaVocabularyGroup={source:StudioActivitySummary;variants:StudioActivitySummary[]};
export function groupBetaVocabularyActivities(activities:readonly StudioActivitySummary[]){
 const groups:BetaVocabularyGroup[]=activities.filter(a=>a.format==='vocabulary_list').map(source=>({source,variants:[]}));const byId=new Map(groups.map(g=>[g.source.id,g]));
 const groupedIds=new Set(groups.map(g=>g.source.id));
 for(const activity of activities){if(groupedIds.has(activity.id))continue;const source=activity.source??{};const recipe=source.generation&&typeof source.generation==='object'?source.generation as Record<string,unknown>:null;const id=typeof source.vocabListId==='string'?source.vocabListId:typeof recipe?.vocabListId==='string'?recipe.vocabListId:null;const group=id?byId.get(id):undefined;if(group){group.variants.push(activity);groupedIds.add(activity.id);}}
 return {groups,groupedIds};
}
export function filterBetaVocabularyGroups(groups:readonly BetaVocabularyGroup[],query:string,format:string){
 const term=query.trim().toLowerCase();return groups.flatMap(group=>{const parentMatches=!term||group.source.title.toLowerCase().includes(term);const variants=group.variants.filter(v=>(!format||format===v.format)&&(!term||parentMatches||v.title.toLowerCase().includes(term)));const show=format==='vocabulary_list'?parentMatches:format?variants.length>0:parentMatches||variants.length>0;return show?[{...group,variants}]:[];});
}
