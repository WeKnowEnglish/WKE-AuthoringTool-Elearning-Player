const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

/** Carry only a library ID through class creation, never an arbitrary redirect. */
export function libraryJourneyItem(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value : null;
}

export function newClassForLibraryHref(
  itemId: string,
  source?: unknown,
): string {
  const item = libraryJourneyItem(itemId);
  return item
    ? `/teacher/classes/new?libraryItem=${item}${source === "first-lesson" ? "&from=first-lesson" : ""}`
    : "/teacher/classes/new";
}

export function classCreatedDestination(
  itemId: unknown,
  classId: string,
  source?: unknown,
): string {
  const item = libraryJourneyItem(itemId);
  return item && UUID.test(classId)
    ? `/teacher/activity-builder/library/${item}?class=${classId}${source === "first-lesson" ? "&from=first-lesson" : ""}`
    : "/teacher/classes?notice=class_created";
}
