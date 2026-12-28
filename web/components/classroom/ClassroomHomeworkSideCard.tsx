import Link from "next/link";
import type { StudentHomeworkCard } from "@/lib/class-homework/types";
import { StudentWorkInbox } from "@/components/primary/StudentWorkInbox";

type Props = {
  items: StudentHomeworkCard[];
  homeworkBasePath: "/primary" | "/secondary";
  tone?: "primary" | "secondary";
};

export function ClassroomHomeworkSideCard({ items, homeworkBasePath, tone="primary" }: Props) {
  return <div className="min-w-0 space-y-2">
    <StudentWorkInbox enrolled items={items} tone={tone} homeworkPathPrefix={homeworkBasePath+"/homework"} showGreeting={false} compact/>
    <Link href={homeworkBasePath} className={"inline-flex min-h-11 items-center px-2 text-sm font-bold underline " + (tone === "secondary" ? "text-sec-accent" : "text-[var(--pl-purple)]")}>See all homework</Link>
  </div>;
}
