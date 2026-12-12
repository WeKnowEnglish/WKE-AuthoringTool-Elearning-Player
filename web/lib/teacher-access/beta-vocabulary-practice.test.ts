import {beforeEach,describe,it,expect,vi} from 'vitest';
const m=vi.hoisted(()=>({list:vi.fn(),create:vi.fn(),refresh:vi.fn()}));
vi.mock('@/lib/activity-library',()=>({listActivitiesGeneratedFromVocabList:m.list,compileAndPublishQuizzesFromVocabList:m.create,refreshActivitiesFromVocabList:m.refresh,vocabActivityGenerationRecipe:(v:unknown)=>v}));
import {buildBetaVocabularyPractice} from '@/lib/teacher-access/beta-vocabulary-practice';import {createBakeryVocabularyListDocument} from '@/lib/activity-builder/vocabulary-list';
const doc=createBakeryVocabularyListDocument();const existing={id:'existing-cards',format:'flashcards',recipe:null,source:{}};
beforeEach(()=>{vi.clearAllMocks();m.create.mockResolvedValue({list:doc});m.refresh.mockResolvedValue({list:doc});});
describe('selected practice generation',()=>{
 it('requires consent before updating saved variants',async()=>{m.list.mockResolvedValue([existing]);await expect(buildBetaVocabularyPractice({document:doc,sourceId:'words',formats:['flashcards'],allowReplace:false})).rejects.toThrow('confirm');expect(m.refresh).not.toHaveBeenCalled();expect(m.create).not.toHaveBeenCalled();});
 it('updates existing identities and creates only missing selected formats',async()=>{m.list.mockResolvedValue([existing]);await buildBetaVocabularyPractice({document:doc,sourceId:'words',formats:['flashcards','multiple_choice'],allowReplace:true});expect(m.refresh.mock.calls[0][0].activities[0].id).toBe('existing-cards');expect(m.refresh.mock.calls[0][0].activities[0].recipe.sourceFingerprint).toMatch(/^[a-f0-9]{64}$/);expect(m.create.mock.calls[0][0].formats).toEqual(['multiple_choice']);expect(m.create.mock.calls[0][0].mcPromptMode).toBe('definition');});
 it('does not continue creating formats after an update failure',async()=>{m.list.mockResolvedValue([existing]);m.refresh.mockRejectedValue(new Error('offline'));await expect(buildBetaVocabularyPractice({document:doc,sourceId:'words',formats:['flashcards','multiple_choice'],allowReplace:true})).rejects.toThrow('offline');expect(m.create).not.toHaveBeenCalled();});
});
