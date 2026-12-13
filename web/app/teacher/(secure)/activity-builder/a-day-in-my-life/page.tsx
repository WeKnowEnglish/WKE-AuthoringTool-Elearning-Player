import { TeacherPackShelf } from "@/components/digital-packs/TeacherPackShelf";
import { WHOLE_DAY, WHOLE_DAY_PATH } from "@/lib/digital-packs/day-in-my-life";
import { buildDigitalLearningTrack } from "@/lib/digital-packs/to-learning-track";

export default function TeacherDayInMyLifePage() {
  const choices = [
    { id:"complete", name:"Complete pack", description:"All three lessons: a full day, weekday and weekend habits, and a final routine with revision.", pack:buildDigitalLearningTrack(WHOLE_DAY) },
    ...WHOLE_DAY.lessons.map(lesson => ({
      id:lesson.id, name:lesson.title, description:lesson.goal, pack:buildDigitalLearningTrack(WHOLE_DAY,lesson.id),
    })),
  ];
  return <div className="min-h-0 flex-1 overflow-y-auto"><TeacherPackShelf choices={choices} publicPath={WHOLE_DAY_PATH} packName={WHOLE_DAY.title} cefr={WHOLE_DAY.cefr} /></div>;
}
