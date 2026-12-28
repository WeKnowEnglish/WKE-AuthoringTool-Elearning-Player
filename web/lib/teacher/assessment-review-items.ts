import { assessmentPartItemIds, normalizeAssessmentPart, scoreAssessmentPart, type AssessmentPart } from "@/lib/assessment";

type Item = { id: string; label: string; answer: string; expected?: string; correct?: boolean };
/** Translate stored answer keys using the frozen assessment definition, never guessed labels or scores. */
export function assessmentReviewItems(rawPart: AssessmentPart, responses: Record<string, string>): Item[] {
  const part = normalizeAssessmentPart(rawPart);
  const ids = assessmentPartItemIds(part);
  if (part.kind === "speaking_picture_differences" || part.kind === "speaking_question_exchange" || part.kind === "speaking_picture_story") return [];
  return ids.map((id, index) => {
    const stored = responses[id] ?? "";
    let label = `Question ${index + 1}`, answer = stored, expected: string | undefined;
    switch (part.kind) {
      case "definition_match": { const item = part.activity.pairs.find(x => x.id === id); label = item?.definition ?? label; answer = part.activity.pairs.find(x => x.id === stored)?.word ?? part.extraWords?.find(x => x.id === stored)?.word ?? stored; expected = item?.word; break; }
      case "read_and_answer": { const item = part.activity.questions.find(x => x.id === id); label = item?.prompt ?? label; answer = item?.options.find(x => x.id === stored)?.text ?? stored; expected = item?.options.find(x => x.id === item.correctOptionId)?.text; break; }
      case "short_answer_reading": { const item = part.activity.questions.find(x => x.id === id); label = item?.prompt ?? label; expected = item?.acceptedAnswers.join(" / "); break; }
      case "picture_yes_no": { const item = part.activity.statements.find(x => x.id === id); label = item?.text ?? label; expected = item?.correctAnswer; break; }
      case "dialogue_bank": { const item = part.activity.exchanges.find(x => x.id === id); label = item?.prompt ?? label; answer = part.activity.responses.find(x => x.id === stored)?.text ?? stored; expected = part.activity.responses.find(x => x.id === item?.correctResponseId)?.text; break; }
      case "story_bank_title": { if (id === part.activity.titleQuestionId) { label = "Choose the story title"; answer = part.activity.titleOptions.find(x => x.id === stored)?.text ?? stored; expected = part.activity.titleOptions.find(x => x.id === part.activity.correctTitleId)?.text; } else { const item = part.activity.segments.find(x => x.type === "gap" && x.id === id); label = `Story gap ${index + 1}`; answer = part.activity.words.find(x => x.id === stored)?.word ?? stored; expected = part.activity.words.find(x => x.id === (item?.type === "gap" ? item.correctWordId : null))?.word; } break; }
      case "listening_character_match": { const item = part.activity.targets.find(x => x.id === id); label = item?.label ?? label; answer = part.activity.names.find(x => x.id === stored)?.name ?? stored; expected = part.activity.names.find(x => x.id === item?.correctNameId)?.name; break; }
      case "listening_information": { const item = part.activity.fields.find(x => x.id === id); label = item?.label ?? label; expected = item?.acceptedAnswers.join(" / "); break; }
      case "listening_item_match": { const item = part.activity.prompts.find(x => x.id === id); label = item?.label ?? label; answer = part.activity.choices.find(x => x.id === stored)?.label ?? stored; expected = part.activity.choices.find(x => x.id === item?.correctChoiceId)?.label; break; }
      case "listening_picture_choice": { const item = part.activity.items.find(x => x.id === id); answer = item?.choices.find(x => x.id === stored)?.label ?? stored; expected = item?.choices.find(x => x.id === item.correctChoiceId)?.label; break; }
      case "listening_colour_picture": { const item = part.activity.targets.find(x => x.id === id); label = item?.label ?? label; answer = part.activity.palette.find(x => x.id === stored)?.label ?? stored; expected = part.activity.palette.find(x => x.id === item?.correctColourId)?.label; break; }
      case "cloze_choice": { const gap = part.activity.segments.find(x => x.type === "gap" && x.id === id); label = `Gap ${index+1}`; expected = gap?.type === "gap" ? gap.correctAnswer : undefined; break; }
      case "cloze_open": { const gap = part.activity.segments.find(x => x.type === "gap" && x.id === id); label = `Gap ${index+1}`; expected = gap?.type === "gap" ? gap.correctAnswers.join(" / ") : undefined; break; }
    }
    return { id, label, answer: answer || "No answer", expected, correct: stored ? scoreAssessmentPart(part, { [id]: stored }).correct > 0 : undefined };
  });
}
