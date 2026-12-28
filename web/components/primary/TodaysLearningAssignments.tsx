"use client";

import { StudentWorkInbox } from "./StudentWorkInbox";

/** Existing entry used by Primary and Secondary home; class view shares its inbox. */
export function TodaysLearningAssignments(props: React.ComponentProps<typeof StudentWorkInbox>) {
  return <StudentWorkInbox {...props}/>;
}
