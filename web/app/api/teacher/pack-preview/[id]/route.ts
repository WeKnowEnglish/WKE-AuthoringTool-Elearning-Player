import { NextResponse } from "next/server";
import { isTeacher } from "@/lib/auth/roles";
import { canReadPackPreview } from "@/lib/dev/pack-preview-source";
import { getStudioPackInbox } from "@/lib/dev/studio-pack-inbox";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

/**
 * Read back a teacher's own preview pack (Track Builder "Open in tab").
 * Works in production, unlike the dev-only `/api/dev/studio-pack-inbox/[id]`.
 */
export async function GET(_request: Request, { params }: Params) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isTeacher(user)) {
    return NextResponse.json(
      { error: "Sign in as a teacher to open this preview." },
      { status: 401 },
    );
  }

  const { id } = await params;
  const entry = getStudioPackInbox(id);
  if (!canReadPackPreview(entry, user.id) || !entry) {
    return NextResponse.json(
      {
        error:
          "This preview has expired or isn't yours. Go back to the Track Builder and click Open in tab again.",
      },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      id: entry.id,
      format: entry.format,
      filename: entry.filename ?? null,
      pack: entry.pack,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
