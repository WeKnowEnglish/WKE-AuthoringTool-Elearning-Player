import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { HomeworkWritingPromptPlayer } from "@/components/homework/HomeworkWritingPromptPlayer";
import { GradedTrackPlayer } from "@/components/homework/GradedTrackPlayer";
import { HomeworkFlashcardsPlayer } from "@/components/primary/HomeworkFlashcardsPlayer";
import { HomeworkPackQuizPlayer } from "@/components/primary/HomeworkPackQuizPlayer";
import { HomeworkPlayChrome } from "@/components/primary/HomeworkPlayChrome";
import { HomeworkStartGate } from "@/components/primary/HomeworkStartGate";
import { HomeworkStudioActivityPlayer } from "@/components/primary/HomeworkStudioActivityPlayer";
import { SecondaryHomeworkOneShell } from "@/components/secondary/SecondaryHomeworkOneShell";
import { StudentSessionUnavailablePage } from "@/components/homework/StudentSessionUnavailablePage";
import { StudentHomeworkServiceUnavailablePage } from "@/components/homework/StudentHomeworkServiceUnavailablePage";
import { isSecondaryEligibleBand } from "@/lib/auth/student-bands";
import { resolveStudentRouteSession } from "@/lib/auth/student-route-auth";
import { CLASS_HOMEWORK_PAYLOAD_LABELS, type ClassHomeworkPayloadType } from "@/lib/class-homework/types";
import { parseStoredPackFlashcardCards } from "@/lib/class-homework/freeze-pack-flashcards";
import { parseGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import { parseFrozenSecondaryHomeworkTemplateDocument } from "@/lib/class-homework/freeze-homework-template";
import { homeworkPortalPath, resolveHomeworkPortal } from "@/lib/class-homework/portal";
import { getHomeworkForStudent } from "@/lib/data/class-homework";
import {
  getMyHomeworkTemplateSpeakingRecordings,
  getMyHomeworkTemplateSubmission,
} from "@/lib/data/homework-template-submissions";
import { HomeworkJourneyOpenedBeacon } from "@/lib/homework-journey/diagnostics";
import { getMyHomeworkWritingSubmission } from "@/lib/data/homework-writing-submissions";
import { getMyHomeworkCollectionAttempt } from "@/lib/data/homework-collection-attempts";
import { getMyHomeworkCollectionSpeakingRecordings } from "@/lib/data/homework-collection-speaking-recordings";
import { learningBandFromUser, resolveStudentClassroomPath, resolveStudentHomePath } from "@/lib/student-classes/portal-paths";

export const metadata: Metadata = {
  title: "Homework | We Know English",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ homeworkId: string }>;
};

function formatDue(value: string | null) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function homeworkFrame(
  type: ClassHomeworkPayloadType,
): "standard" | "wide" {
  switch (type) {
    case "pack_quiz":
    case "pack_flashcards":
    case "word_pack_practice":
    case "external_note":
    case "writing_prompt":
      return "standard";
    default:
      return "wide";
  }
}

export default async function SecondaryHomeworkPage({ params }: Props) {
  const { homeworkId } = await params;
  const homeworkPath = `/secondary/homework/${encodeURIComponent(homeworkId)}`;
  const session = await resolveStudentRouteSession(homeworkPath);
  if (!session.ok) {
    return <StudentSessionUnavailablePage retryPath={homeworkPath} />;
  }
  const { user } = session;
  if (!isSecondaryEligibleBand(learningBandFromUser(user))) {
    redirect("/primary?message=secondary_for_a2");
  }

  const detail = await getHomeworkForStudent(homeworkId, session);
  if (!detail.ok) {
    if (detail.recovery === "retry") {
      return <StudentHomeworkServiceUnavailablePage retryPath={homeworkPath} />;
    }
    notFound();
  }

  const { homework, quizQuestions } = detail;
  const payload = homework.payload;
  if (resolveHomeworkPortal(payload, learningBandFromUser(user)) === "primary") {
    redirect(homeworkPortalPath(homeworkId, "primary"));
  }
  const needsTemplateSubmission =
    (payload.type === "homework_template" &&
      payload.templateId === "secondary-homework-template-one") ||
    (payload.type === "graded_track" && payload.level === "secondary");
  const needsWritingSubmission = payload.type === "writing_prompt";
  const gradedFreeze = payload.type === "graded_track"
    ? parseGradedTrackFreezeDocument(payload.document)
    : null;
  const [templateSubmission, templateRecordings, writingSubmission, collectionAttempt, collectionSpeakingRecordings] = await Promise.all([
    needsTemplateSubmission ? getMyHomeworkTemplateSubmission(homework.id, session) : Promise.resolve(null),
    needsTemplateSubmission ? getMyHomeworkTemplateSpeakingRecordings(homework.id, session) : Promise.resolve([]),
    needsWritingSubmission ? getMyHomeworkWritingSubmission(homework.id, session) : Promise.resolve(null),
    gradedFreeze?.collectionDocument ? getMyHomeworkCollectionAttempt(homework.id, session) : Promise.resolve(null),
    gradedFreeze?.collectionDocument ? getMyHomeworkCollectionSpeakingRecordings(homework.id, session) : Promise.resolve([]),
  ]);
  const gradedSpeakingRecordings = [...templateRecordings, ...collectionSpeakingRecordings];
  const flashcardCards =
    payload.type === "pack_flashcards"
      ? parseStoredPackFlashcardCards(payload.cards ?? [])
      : [];
  const typeLabel = CLASS_HOMEWORK_PAYLOAD_LABELS[payload.type];
  const eyebrow = `${homework.classTitle} · ${typeLabel}`;

  return (
    <HomeworkPlayChrome
      title={homework.title}
      eyebrow={eyebrow}
      dueLabel={formatDue(homework.dueAt)}
      instructions={homework.instructions || null}
      closed={homework.status === "closed"}
      classHref={resolveStudentClassroomPath(homework.classId, learningBandFromUser(user))}
      homeHref={resolveStudentHomePath(learningBandFromUser(user))}
      frame={homeworkFrame(payload.type)}
    >
      <HomeworkJourneyOpenedBeacon
        surface="student"
        name="homework_opened"
        homeworkId={homework.id}
        classId={homework.classId}
        synthetic={homework.title.startsWith("WKE-003")}
      />
      <HomeworkStartGate
        typeLabel={typeLabel}
        closed={homework.status === "closed"}
        alreadyCompleted={Boolean(homework.completedAt)}
      >
      {payload.type === "external_note" ? (
        <div className="rounded-xl border-2 border-neutral-800 bg-white px-4 py-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-neutral-600">
            Teacher note
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-base font-semibold text-neutral-900">
            {payload.body}
          </p>
          <Link
            href="/secondary"
            className="mt-5 inline-flex min-h-12 items-center justify-center rounded-md border-2 border-neutral-900 bg-neutral-900 px-5 text-sm font-extrabold text-white"
          >
            Back to Secondary home
          </Link>
        </div>
      ) : null}

      {payload.type === "writing_prompt" ? (
        <HomeworkWritingPromptPlayer
          key={user.id + ":" + homework.id}
          homeworkId={homework.id}
          studentId={user.id}
          prompt={payload.prompt}
          payloadInstructions={payload.instructions}
          minWords={payload.minWords}
          alreadyCompleted={Boolean(homework.completedAt)}
          initialSubmission={writingSubmission}
          homeHref="/secondary"
          homeLabel="Back to Secondary home"
        />
      ) : null}

      {payload.type === "word_pack_practice" ? (
        <div className="rounded-xl border-2 border-neutral-800 bg-white px-4 py-5">
          <h2 className="text-lg font-extrabold text-neutral-900">{payload.packTitle}</h2>
          <p className="mt-1 text-sm font-semibold text-neutral-600">
            Practice {payload.wordCount} word{payload.wordCount === 1 ? "" : "s"} from this pack on
            the Secondary daily path.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/secondary"
              className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-neutral-900 bg-neutral-900 px-5 text-sm font-extrabold text-white"
            >
              Back to Secondary home
            </Link>
          </div>
        </div>
      ) : null}

      {payload.type === "pack_quiz" ? (
        quizQuestions && quizQuestions.length > 0 ? (
          <HomeworkPackQuizPlayer
            homeworkId={homework.id}
            title={payload.quizTitle}
            questions={quizQuestions}
            alreadyCompleted={Boolean(homework.completedAt)}
          />
        ) : (
          <p className="rounded-xl border-2 border-dashed border-neutral-400 bg-white px-4 py-5 text-sm font-semibold text-neutral-600">
            Quiz content is not available yet. Ask your teacher to check the pack quiz.
          </p>
        )
      ) : null}

      {payload.type === "pack_flashcards" ? (
        flashcardCards.length > 0 ? (
          <HomeworkFlashcardsPlayer
            homeworkId={homework.id}
            title={payload.setTitle}
            cards={flashcardCards}
            alreadyCompleted={Boolean(homework.completedAt)}
          />
        ) : (
          <p className="rounded-xl border-2 border-dashed border-neutral-400 bg-white px-4 py-5 text-sm font-semibold text-neutral-600">
            Flashcard content is not available yet. Ask your teacher to check the set.
          </p>
        )
      ) : null}

      {payload.type === "studio_activity" ? (
        <HomeworkStudioActivityPlayer
          key={user.id + ":" + homework.id}
          studentId={user.id}
          homeworkId={homework.id}
          activityId={payload.activityId}
          format={payload.format}
          title={payload.title}
          pack={payload.pack}
          alreadyCompleted={Boolean(homework.completedAt)}
        />
      ) : null}

      {payload.type === "homework_template" && payload.templateId === "secondary-homework-template-one" ? (
        <SecondaryHomeworkOneShell
          key={user.id + ":" + homework.id}
          studentId={user.id}
          homeworkId={homework.id}
          alreadyCompleted={Boolean(homework.completedAt)}
          homeHref="/secondary"
          initialSubmission={templateSubmission}
          initialRecording={templateRecordings[0]}
          content={
            payload.document
              ? (parseFrozenSecondaryHomeworkTemplateDocument(payload.document) ?? undefined)
              : undefined
          }
        />
      ) : null}

      {payload.type === "graded_track" && payload.level === "secondary" && gradedFreeze ? (
        <GradedTrackPlayer
          key={user.id + ":" + homework.id}
          freeze={gradedFreeze}
          homeworkId={homework.id}
          studentId={user.id}
          alreadyCompleted={Boolean(homework.completedAt)}
          initialCollectionAttempt={collectionAttempt}
          initialTemplateSubmission={templateSubmission}
          initialSpeakingRecordings={gradedSpeakingRecordings}
          homeHref="/secondary"
        />
      ) : null}
      </HomeworkStartGate>
    </HomeworkPlayChrome>
  );
}
