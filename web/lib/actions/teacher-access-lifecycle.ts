"use server";

import { revalidatePath } from "next/cache";
import { requireAdminContext } from "@/lib/admin/admin-context";

/** The service-only RPC updates current access and its audit record atomically. */
export async function setTeacherAccessStatus(input: {
  userId: string;
  status: "approved" | "suspended";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const gate = await requireAdminContext();
  if (!gate.ok) return gate;
  if (input.status !== "approved" && input.status !== "suspended") {
    return { ok: false, error: "Choose approved or suspended access." };
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.userId)) {
    return { ok: false, error: "Choose a valid teacher account." };
  }
  if (input.userId === gate.ctx.userId) {
    return { ok: false, error: "You cannot change your own access." };
  }
  const { error } = await gate.ctx.service.rpc("set_teacher_account_access", {
    p_actor_id: gate.ctx.userId,
    p_teacher_id: input.userId,
    p_status: input.status,
  });
  if (error) {
    return { ok: false, error: `Teacher access could not be changed: ${error.message}` };
  }
  revalidatePath("/teacher/admin/teachers");
  revalidatePath("/teacher/admin");
  return { ok: true };
}
