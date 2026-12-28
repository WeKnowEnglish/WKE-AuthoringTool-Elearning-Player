import { BetaVocabularyEditorSession } from "@/components/teacher/beta/BetaVocabularyEditorSession";
import { Suspense } from "react";
import { GuidedAuthoringFlowStepper } from "@/components/teacher/activity-builder/GuidedAuthoringFlowStepper";
import { BetaVocabularyWorkspace } from "@/components/teacher/beta/BetaVocabularyWorkspace";
import { listTeacherClassOptions } from "@/lib/data/teacher-classes";
import { VocabularyListWorkspace } from "@/components/teacher/activity-builder/VocabularyListWorkspace";
import { studioOriginFromEnv } from "@/lib/activity-builder/catalog";
import { isTeacher, isTeacherBeta, isTeacherLight } from "@/lib/auth/roles";
import { listPublishedPlatformSearchEntries } from "@/lib/data/platform-lexicon";
import { listMasterLexiconOverrides } from "@/lib/data/platform-lexicon-overrides";
import { listTeacherLexiconEntries } from "@/lib/data/teacher-lexicon";
import { createClient } from "@/lib/supabase/server";
import {
  applyMasterOverrides,
  mergePlatformSearchEntries,
} from "@/lib/vocabulary/platform-lexicon";
import { getPrimaryVocabularySearchEntries } from "@/lib/vocabulary/primary-candidates";

export const dynamic = "force-dynamic";

export default async function TeacherVocabularyListsPage({ searchParams }: { searchParams: Promise<{ activity?: string; draft?: string; stage?: string; advanced?: string; variant?: string; guided?: string }> }) {
  const { activity, draft, stage, advanced, variant, guided } = await searchParams;
  const supabase = await createClient();
  const { data: { user: betaUser } } = await supabase.auth.getUser();
  // The chooser opts all approved teachers into the existing guided editor.
  // Direct full-editor links keep their legacy behavior; advanced always wins.
  if (isTeacher(betaUser) && betaUser?.id && advanced !== "1" && (isTeacherBeta(betaUser) || guided === "1")) {
    const classes = await listTeacherClassOptions().then(items=>({items,failed:false}),()=>({items:[],failed:true}));
    return <BetaVocabularyEditorSession ownerId={betaUser.id} activityId={activity} draftId={draft}><BetaVocabularyWorkspace ownerId={betaUser.id} activityId={activity} draftId={draft} initialStage={stage} initialVariant={variant} guidedEntry={guided === "1"} classes={classes.items} classLoadError={classes.failed} /></BetaVocabularyEditorSession>;
  }
  const [teacherLexicon, publishedPlatform, masterOverrides, user] = await Promise.all([
    listTeacherLexiconEntries().catch(() => []),
    listPublishedPlatformSearchEntries().catch(() => []),
    listMasterLexiconOverrides().catch(() => []),
    createClient().then((supabase) =>
      supabase.auth.getUser().then(({ data }) => data.user),
    ),
  ]);

  const platformEntries = applyMasterOverrides(
    mergePlatformSearchEntries(getPrimaryVocabularySearchEntries(), publishedPlatform),
    masterOverrides,
  );

  const workspace = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pt-2 sm:px-4">
        <Suspense fallback={null}><GuidedAuthoringFlowStepper current="word_list" /></Suspense>
      </div>
      <VocabularyListWorkspace
        guidedBeta={isTeacherBeta(user)}
        openLibraryId={activity}
        studioOrigin={studioOriginFromEnv()}
        initialPlatformEntries={platformEntries}
        initialTeacherLexicon={teacherLexicon}
        showLexiconReviewLink={!isTeacherLight(user)}
      />
    </div>
  );
  return isTeacher(user)&&(isTeacherBeta(user)||guided==="1")&&user?.id ? <BetaVocabularyEditorSession ownerId={user.id} activityId={activity} draftId={draft}>{workspace}</BetaVocabularyEditorSession> : workspace;
}
