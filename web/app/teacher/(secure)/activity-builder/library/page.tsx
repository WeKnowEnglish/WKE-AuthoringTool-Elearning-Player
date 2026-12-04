import { WkeLibraryBrowse } from "@/components/teacher/wke-library/WkeLibraryBrowse";
import { isAdmin } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { listTeacherClasses } from "@/lib/data/teacher-classes";
import {
  listPublishedWkeLibraryItems,
  listMyWkeLibrarySubmissions,
  listPendingWkeLibrarySubmissions,
} from "@/lib/actions/wke-library";

export const dynamic = "force-dynamic";

export default async function TeacherWkeLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const { collection } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [catalog, contributions] = await Promise.allSettled([
    listPublishedWkeLibraryItems({ limit: 200 }),
    listMyWkeLibrarySubmissions(),
  ]);
  const pendingItems = isAdmin(user)
    ? await listPendingWkeLibrarySubmissions()
    : [];
  let classes: Awaited<ReturnType<typeof listTeacherClasses>> = [];
  let classLoadError = false;
  try {
    classes = await listTeacherClasses();
  } catch {
    // The curated library must remain usable even if class roster data is
    // temporarily unavailable. Assignment can be retried after the query recovers.
    classLoadError = true;
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-sky-50/40 to-stone-50">
      <WkeLibraryBrowse
        initialCollection={collection}
        initialItems={
          catalog.status === "fulfilled"
            ? [...catalog.value, ...pendingItems]
            : undefined
        }
        initialSubmissions={
          contributions.status === "fulfilled" ? contributions.value : []
        }
        isAdmin={isAdmin(user)}
        classes={classes
          .filter((item) => !item.archived_at)
          .map((item) => ({ id: item.id, title: item.title }))}
        classLoadError={classLoadError}
      />
    </div>
  );
}
