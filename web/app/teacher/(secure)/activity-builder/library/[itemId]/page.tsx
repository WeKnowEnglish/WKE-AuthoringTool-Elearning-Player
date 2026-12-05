import { notFound } from "next/navigation";
import {
  getPublishedWkeLibraryItem,
  getWkeLibraryItemForAdmin,
} from "@/lib/actions/wke-library";
import { isAdmin } from "@/lib/auth/roles";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { LibraryActivityPreview } from "@/components/teacher/wke-library/LibraryActivityPreview";
import { listTeacherClassOptions } from "@/lib/data/teacher-classes";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";

export const dynamic = "force-dynamic";

export default async function LibraryPreviewPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const { itemId } = await params;
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      itemId,
    )
  )
    notFound();
  // Unpublished content is available only through the independently authorized admin read.
  const { user } = await getRequestAuth();
  const [item, classResult] = await Promise.all([
    isAdmin(user)
      ? getWkeLibraryItemForAdmin(itemId)
      : getPublishedWkeLibraryItem(itemId),
    listTeacherClassOptions().then(
      (classes) => ({ classes, failed: false }),
      () => ({ classes: [], failed: true }),
    ),
  ]);
  let view: ReturnType<typeof spacePackToLessonScreens> | null = null;
  try {
    view = spacePackToLessonScreens(item.format, item.pack, item.id);
  } catch {
    /* Some legacy document formats need their own preview renderer. */
  }
  const summary = {
    ...item,
    pack: undefined,
    authoring: undefined,
    source: undefined,
  };
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <LibraryActivityPreview
        item={summary}
        view={view}
        classLoadError={classResult.failed}
        classes={classResult.classes}
      />
    </div>
  );
}
