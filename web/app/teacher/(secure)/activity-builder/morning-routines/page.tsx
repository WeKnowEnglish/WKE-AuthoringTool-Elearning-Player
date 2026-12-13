import { TeacherPackShelf } from "@/components/digital-packs/TeacherPackShelf";
import { MORNING_ROUTINES, MORNING_ROUTINES_PATH } from "@/lib/digital-packs/morning-routines";
import { buildDigitalLearningTrack } from "@/lib/digital-packs/to-learning-track";

export default function TeacherMorningRoutinesPage() {
  const choices = [
    {id:"complete",name:"Complete pack",description:"All three lessons, from morning vocabulary to the final performance and revision.",pack:buildDigitalLearningTrack(MORNING_ROUTINES)},
    ...MORNING_ROUTINES.lessons.map(lesson => ({
      id:lesson.id, name:lesson.title, description:lesson.goal, pack:buildDigitalLearningTrack(MORNING_ROUTINES,lesson.id),
    })),
  ];
  return <div className="min-h-0 flex-1 overflow-y-auto"><TeacherPackShelf choices={choices} publicPath={MORNING_ROUTINES_PATH} packName={MORNING_ROUTINES.subtitle} cefr={MORNING_ROUTINES.cefr} /></div>;
}
