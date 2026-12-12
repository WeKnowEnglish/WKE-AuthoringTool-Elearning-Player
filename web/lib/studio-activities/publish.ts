import "server-only";
import { randomUUID } from "node:crypto";
import { studioCreationId, sameStudioCreation } from "@/lib/studio-activities/creation-key";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  bankPathForStudioActivity,
  playPathForStudioActivity,
} from "@/lib/studio-activities/paths";
import type {
  PublishStudioActivityInput,
  PublishStudioActivityResult,
  StudioActivityFormat,
} from "@/lib/studio-activities/types";
import {
  isStudioActivityFormat,
  normalizeStudioActivitySource,
  normalizeStudioActivityTitle,
  validateStudioActivityPack,
} from "@/lib/studio-activities/validate";

export class StudioActivityValidationError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "StudioActivityValidationError";
  }
}

export async function publishStudioActivity(
  supabase: SupabaseClient,
  user: User,
  input: PublishStudioActivityInput,
): Promise<PublishStudioActivityResult> {
  if (!isStudioActivityFormat(input.format)) {
    throw new StudioActivityValidationError(
      "format must be a supported Studio activity format.",
    );
  }
  const format = input.format as StudioActivityFormat;

  let validated: ReturnType<typeof validateStudioActivityPack>;
  try {
    validated = validateStudioActivityPack(format, input.pack, input.authoring);
  } catch (error) {
    throw new StudioActivityValidationError(
      error instanceof Error ? error.message : "Invalid pack.",
    );
  }

  let title: string;
  try {
    title = normalizeStudioActivityTitle(
      input.title?.trim() || validated.defaultTitle,
    );
  } catch (error) {
    throw new StudioActivityValidationError(
      error instanceof Error ? error.message : "Invalid title.",
    );
  }

  const source = normalizeStudioActivitySource(input.source, {
    ...(input.filename?.trim() ? { filename: input.filename.trim() } : {}),
    publishedAt: new Date().toISOString(),
    studioRevision: randomUUID(),
  });

  const updateId = typeof input.id === "string" ? input.id.trim() : "";
  const now = new Date().toISOString();
  const guarded = input.expectedRevision !== undefined;
  if (guarded && (!updateId || (input.expectedRevision !== null && (typeof input.expectedRevision !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(input.expectedRevision))))) {
    throw new StudioActivityValidationError("A valid expected_revision is required for a guarded update.");
  }
  const creationKey = input.creationKey;
  let createId: string | undefined;
  if (creationKey != null) {
    if (updateId) throw new StudioActivityValidationError("Use an activity id for updates or a creation key for first saves, not both.");
    try { createId = studioCreationId(user.id, creationKey); }
    catch (error) { throw new StudioActivityValidationError(error instanceof Error ? error.message : "Invalid creation key."); }
  }

  if (updateId) {
    let update = supabase
      .from("studio_activities")
      .update({
        format,
        title,
        pack: validated.pack,
        authoring: validated.authoring,
        source,
        updated_at: now,
      })
      .eq("id", updateId)
      .eq("teacher_id", user.id);
    if (guarded) update = input.expectedRevision === null
      ? update.is("source->>studioRevision", null)
      : update.eq("source->>studioRevision", input.expectedRevision!);
    const { data: row, error } = await update
      .select("id, title, format, created_at, updated_at, source")
      .maybeSingle();

    if (error) {
      const hint =
        /studio_activities|schema cache|does not exist|vocabulary_list/i.test(
          error.message,
        )
          ? " Apply migrations 070_studio_activities.sql and 074_studio_activities_vocabulary_list.sql."
          : "";
      throw new Error(`${error.message}${hint}`);
    }
    if (!row && guarded) {
      const { data: existing, error: lookupError } = await supabase.from("studio_activities")
        .select("id, title, format, created_at, updated_at, pack, authoring, source")
        .eq("id", updateId).eq("teacher_id", user.id).maybeSingle();
      // An identical current value can recover a lost update confirmation without another write.
      if (!lookupError && existing && sameStudioCreation(existing, { format, title, pack: validated.pack, authoring: validated.authoring, source })) {
        return { id: existing.id, title: existing.title, format: existing.format as StudioActivityFormat,
          playPath: playPathForStudioActivity(format, existing.id), bankPath: bankPathForStudioActivity(existing.id),
          created_at: existing.created_at, updated_at: existing.updated_at ?? existing.created_at,
          revision: typeof existing.source?.studioRevision === "string" ? existing.source.studioRevision : null };
      }
      if (lookupError) throw new Error("This save could not be confirmed. Keep your edits open and retry.");
      throw new StudioActivityValidationError("This activity changed in another tab. Your edits have not replaced the saved version. Review the saved version before saving again.", 409);
    }
    if (!row) {
      throw new StudioActivityValidationError(
        "Activity not found. It may belong to another teacher or was deleted.",
      );
    }

    const id = row.id as string;
    return {
      id,
      title: row.title as string,
      format: row.format as StudioActivityFormat,
      playPath: playPathForStudioActivity(format, id),
      bankPath: bankPathForStudioActivity(id),
      created_at: row.created_at as string,
      updated_at: (row.updated_at ?? row.created_at) as string,
      revision: typeof row.source?.studioRevision === "string" ? row.source.studioRevision : null,
    };
  }

  const { data: row, error } = await supabase
    .from("studio_activities")
    .insert({
      ...(createId ? { id: createId } : {}),
      teacher_id: user.id,
      format,
      title,
      pack: validated.pack,
      authoring: validated.authoring,
      source,
    })
    .select("id, title, format, created_at, updated_at, source")
    .single();

  if (createId && error?.code === "23505") {
    const { data: existing, error: lookupError } = await supabase
      .from("studio_activities")
      .select("id, title, format, created_at, updated_at, pack, authoring, source")
      .eq("id", createId)
      .eq("teacher_id", user.id)
      .maybeSingle();
    if (lookupError) throw new Error("The first save may have succeeded, but its confirmation could not be recovered. Retry the same draft.");
    if (!existing || !sameStudioCreation(existing, { format, title, pack: validated.pack, authoring: validated.authoring, source })) {
      throw new StudioActivityValidationError("A different saved version already exists for this draft. Reopen My activities and review it before saving changes.", 409);
    }
    return { id: existing.id, title: existing.title, format: existing.format as StudioActivityFormat,
      playPath: playPathForStudioActivity(format, existing.id), bankPath: bankPathForStudioActivity(existing.id), created_at: existing.created_at,
      updated_at: existing.updated_at ?? existing.created_at, revision: typeof existing.source?.studioRevision === "string" ? existing.source.studioRevision : null };
  }

  if (error || !row) {
    const hint =
      /studio_activities|schema cache|does not exist|vocabulary_list/i.test(
        error?.message ?? "",
      )
        ? " Apply migrations 070_studio_activities.sql and 074_studio_activities_vocabulary_list.sql."
        : "";
    throw new Error(`${error?.message ?? "Could not save studio activity."}${hint}`);
  }

  const id = row.id as string;
  return {
    id,
    title: row.title as string,
    format: row.format as StudioActivityFormat,
    playPath: playPathForStudioActivity(format, id),
    bankPath: bankPathForStudioActivity(id),
    created_at: row.created_at as string,
    updated_at: (row.updated_at ?? row.created_at) as string,
    revision: typeof row.source?.studioRevision === "string" ? row.source.studioRevision : null,
  };
}
