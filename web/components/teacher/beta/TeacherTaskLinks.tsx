import Link from "next/link";
import {
  BookOpen,
  Users,
  FolderOpen,
  ListChecks,
  Route,
  Pencil,
  ChevronRight,
  Video,
} from "lucide-react";

const icons = {
  live: Video,
  library: BookOpen,
  classes: Users,
  activities: FolderOpen,
  quiz: ListChecks,
  track: Route,
  vocabulary: Pencil,
};
export function TeacherTaskLinks({
  items,
}: {
  items: readonly {
    href: string;
    title: string;
    description: string;
    icon: keyof typeof icons;
  }[];
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white divide-y divide-stone-100">
      {items.map((item) => {
        const Icon = icons[item.icon];
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={item.href !== "/teacher/activities"}
            className="flex min-h-20 items-center gap-3 px-4 py-4 transition hover:bg-violet-50/50 sm:px-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-stone-900 sm:text-base">
                {item.title}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-stone-600 sm:text-sm">
                {item.description}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
          </Link>
        );
      })}
    </div>
  );
}
