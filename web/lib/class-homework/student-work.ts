import type { StudentHomeworkCard } from "./types";

function stamp(value: string | null): number {
  const parsed = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}

/** Only server-authorized, assigned and unfinished work can be recommended.
 * A due date is not a cutoff; older assigned work stays available. */
export function studentWorkGroups(items: readonly StudentHomeworkCard[]) {
  const open = items.filter(item => item.status === "assigned" && !item.completedAt)
    .sort((a,b) => (stamp(a.dueAt) - stamp(b.dueAt)) || (stamp(a.assignedAt) - stamp(b.assignedAt)));
  const completed = items.filter(item => Boolean(item.completedAt));
  const closed = items.filter(item => item.status === "closed" && !item.completedAt);
  return { next: open[0] ?? null, upcoming: open.slice(1), completed, closed };
}
