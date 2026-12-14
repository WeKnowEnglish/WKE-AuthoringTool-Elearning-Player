import { vocabularyFingerprint } from "@/lib/activity-builder/vocabulary-list/fingerprint";
import { compileAndPublishQuizzesFromVocabList, listActivitiesGeneratedFromVocabList, refreshActivitiesFromVocabList, vocabActivityGenerationRecipe, type VocabCompileFormat } from "@/lib/activity-library";
import type { VocabularyListDocument } from "@/lib/activity-builder/vocabulary-list/types";
import { betaBuildPlan, betaVocabularyIssues } from "@/lib/teacher-access/beta-vocabulary-flow";

/** Keep existing identities and snapshot behavior. The caller must obtain explicit replacement consent. */
export async function buildBetaVocabularyPractice(input: { document: VocabularyListDocument; sourceId: string; formats: VocabCompileFormat[]; allowReplace: boolean }) {
  const issues=betaVocabularyIssues(input.document,input.formats);if(issues.length)throw new Error(issues[0]);
  const existing=await listActivitiesGeneratedFromVocabList(input.sourceId);
  const plan=betaBuildPlan(input.formats,existing);
  if(plan.update.length&&!input.allowReplace)throw new Error("Saved practice already exists. Review the replacement warning and confirm before updating it.");
  let document=input.document;
  const fingerprint=await vocabularyFingerprint(document);
  if(plan.update.length){
    const activities=plan.update.map(item=>({...item,recipe:{...(item.recipe??vocabActivityGenerationRecipe({vocabListId:input.sourceId,format:item.format})),sourceFingerprint:fingerprint,settings:{...(item.recipe?.settings??{}),...(item.format==='multiple_choice'?{mcPromptMode:'definition' as const,mcOptionCount:Math.min(4,document.entries.filter(e=>e.word.trim()).length)}:{})}}}));
    const refreshed=await refreshActivitiesFromVocabList({list:document,vocabListId:input.sourceId,activities,guardRevisions:true});document=refreshed.list;
  }
  if(plan.create.length){const created=await compileAndPublishQuizzesFromVocabList({list:document,vocabListId:input.sourceId,formats:plan.create,creationKeyPrefix:`beta-practice:${input.sourceId}`,sourceFingerprint:fingerprint,mcPromptMode:'definition',mcOptionCount:Math.min(4,document.entries.filter(e=>e.word.trim()).length)});document=created.list;}
  return {document,variants:await listActivitiesGeneratedFromVocabList(input.sourceId)};
}
