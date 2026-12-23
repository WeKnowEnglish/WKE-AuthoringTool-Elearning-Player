/** Presentation only. Every token/ink route must still authorize the participant. */
export function usesUnifiedClassroom(input: { study?: string; media?: string } = {}) {
  return input.study !== "false" && input.media !== "false";
}
