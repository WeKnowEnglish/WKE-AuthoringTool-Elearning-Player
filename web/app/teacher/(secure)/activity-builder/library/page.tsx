import { WkeLibraryBrowse } from "@/components/teacher/wke-library/WkeLibraryBrowse";
import { isAdmin } from "@/lib/auth/roles";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { listTeacherClassOptions } from "@/lib/data/teacher-classes";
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
  const { user } = await getRequestAuth();
  const [catalog, contributions, pending, classes] = await Promise.allSettled([
    listPublishedWkeLibraryItems({ limit: 200 }),
    listMyWkeLibrarySubmissions(),
    isAdmin(user) ? listPendingWkeLibrarySubmissions() : Promise.resolve([]),
    listTeacherClassOptions(),
  ]);
  const pendingItems = pending.status === "fulfilled" ? pending.value : [];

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
        classes={classes.status === "fulfilled" ? classes.value : []}
        classLoadError={classes.status === "rejected"}
      />
    </div>
  );
}
