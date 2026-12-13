import { parseLearningTrackLessonPlayerPack, type LearningTrackBeatPlan } from "@/lib/learning-tracks/parse-track-pack";
import type { DigitalPack, PackActivity } from "./types";

const sequencePositions = ["first", "second", "third", "fourth", "fifth", "last"];
const rotate = <T,>(items: T[], offset: number) => [...items.slice(offset), ...items.slice(0, offset)];

function buildScreens(pack: DigitalPack, activity: PackActivity): unknown[] {
  const card = (id: string) => {
    const found = pack.cards[id];
    if (!found) throw new Error(`Missing picture: ${id}`);
    return found;
  };
  switch (activity.kind) {
    case "study": return [{
      type: "interaction", subtype: "flashcards", activity_name: activity.title, body_text: activity.instruction, shuffle_cards: false,
      cards: activity.cards.map((id) => ({
        id, faces: { word: card(id).label, example: card(id).sentence, picture_url: card(id).image },
        front_faces: ["picture"], back_faces: ["word", "example"], example_audio_url: card(id).audio,
      })),
    }];
    case "quiz": return activity.items.map((item, i) => ({
      type: "interaction", subtype: "mc_quiz", body_text: activity.title, question: item.prompt,
      ...(item.image ? { image_url: card(item.image).image } : {}),
      ...(item.audio ? { prompt_audio_url: item.audio } : {}),
      options: item.options.map((label, j) => ({ id: `choice-${j}`, label })),
      correct_option_id: `choice-${item.options.indexOf(item.correct)}`, shuffle_options: true,
      quiz_group_id: `${pack.id}-${activity.id}`, quiz_group_title: activity.title, quiz_group_order: i,
    }));
    case "sequence": return activity.items.flatMap((story) => story.order.map((id, i) => ({
      type: "interaction", subtype: "listen_and_choose",
      body_text: `Listen to ${story.name}. Which picture comes ${i === story.order.length - 1 ? "last" : (sequencePositions[i] ?? `in position ${i + 1}`)}?`,
      prompt_audio_url: story.audio, dialog_text: story.transcript, auto_play: false, shuffle_choices: true,
      choices: rotate(rotate(story.order, i).slice(0, 3), 2).map((key) => ({ id: key, image_url: card(key).image, label: card(key).label })),
      correct_choice_id: id, quiz_group_id: `${pack.id}-${activity.id}-${story.id}`, quiz_group_title: activity.title, quiz_group_order: i,
    })));
    case "tiles": return activity.items.map((item) => ({
      type: "interaction", subtype: "drag_sentence", body_text: item.prompt,
      sentence_slots: item.order.map(() => ""), word_bank: item.bank, correct_order: item.order,
    }));
    case "response": case "planner": return [{
      type: "interaction", subtype: "essay", prompt: `${activity.title}\n\n${activity.instruction}\n\n${activity.fields.map(([,label]) => label).join(" • ")}${activity.support ? `\n\n${activity.support.label}: ${activity.support.text}` : ""}`,
      min_chars: 3, feedback_text: activity.checks.join(" · "), show_keywords_to_students: false,
    }];
  }
}

/** Use the existing track and homework formats for all topics. Public practice
 * has nicer pick-and-order controls; class playback uses native questions. */
export function buildDigitalLearningTrack(pack: DigitalPack, selected: string = "complete") {
  const lessons = selected === "complete" ? pack.lessons : pack.lessons.filter((lesson) => lesson.id === selected);
  if (!lessons.length) throw new Error("Unknown digital lesson.");
  const screens: unknown[] = [];
  const beat_plan: LearningTrackBeatPlan[] = [];
  for (const lesson of lessons) {
    for (const activity of lesson.activities) {
      const next = buildScreens(pack, activity);
      beat_plan.push({
        id: `${lesson.id}-${activity.id}`, kind: activity.kind, label: activity.title,
        estimatedMinutes: lesson.minutes / lesson.activities.length,
        screenCount: next.length, screenStart: screens.length, screenEnd: screens.length + next.length,
      });
      screens.push(...next);
    }
  }
  const minutes = lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
  return parseLearningTrackLessonPlayerPack({
    version: 1, kind: "lessonplayer-track-pack", id: `${pack.id}-${selected}`,
    pack_id: pack.id, pack_title: pack.subtitle,
    title: selected === "complete" ? `${pack.subtitle} · Complete digital pack` : `${pack.subtitle} · ${lessons[0]!.title}`,
    track_index: selected === "complete" ? 0 : pack.lessons.indexOf(lessons[0]!) + 1,
    aim: lessons.map((lesson) => lesson.goal).join(" "),
    duration_target_min: minutes, estimated_minutes: minutes, cefr: pack.cefr, beat_plan, screens,
  });
}
