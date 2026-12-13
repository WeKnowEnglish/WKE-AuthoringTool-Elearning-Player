import { TeacherPackShelf } from "@/components/digital-packs/TeacherPackShelf";
import { SCHOOL_THINGS, SCHOOL_THINGS_PRACTICE_PATH } from "@/lib/digital-packs/school-things";
import { buildDigitalLearningTrack } from "@/lib/digital-packs/to-learning-track";

export default function TeacherSchoolThingsPage() {
  const choices = [
    { id:"complete", name:"Complete pack", description:"Name eight objects, practise polite borrowing, and rehearse a classroom exchange with a return.", pack:buildDigitalLearningTrack(SCHOOL_THINGS) },
    ...SCHOOL_THINGS.lessons.map(lesson => ({
      id:lesson.id, name:lesson.title, description:lesson.goal, pack:buildDigitalLearningTrack(SCHOOL_THINGS,lesson.id),
    })),
  ];
  return <div className="min-h-0 flex-1 overflow-y-auto"><TeacherPackShelf choices={choices} publicPath={SCHOOL_THINGS_PRACTICE_PATH} packName={SCHOOL_THINGS.title} cefr={SCHOOL_THINGS.cefr} /></div>;
}
