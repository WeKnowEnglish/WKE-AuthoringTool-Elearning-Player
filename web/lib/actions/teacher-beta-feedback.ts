"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { isAdmin, isTeacher } from "@/lib/auth/roles";
import { listAuthUsersPaginated } from "@/lib/admin/admin-context";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { rateLimitAllow } from "@/lib/rate-limit/memory";

const feedbackSchema = z.object({
  requestId: z.string().uuid(),
  category: z.enum(["problem", "suggestion", "question"]),
  message: z.string().trim().min(10).max(3000),
  contextPath: z.string().regex(/^\/teacher(?:\/[a-zA-Z0-9/_-]*)?$/).max(300),
});
type Input = z.infer<typeof feedbackSchema>;
type Result = { ok: true; reference: string; conversationId: string } | { ok: false; error: string };

export async function submitTeacherBetaFeedback(input: Input): Promise<Result> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a category and describe your feedback in 10 to 3,000 characters." };
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id || !isTeacher(user)) return { ok: false, error: "Teacher authentication required." };
    const value = parsed.data;
    const body = `Teacher beta feedback · ${value.category}\nPage: ${value.contextPath}\n\n${value.message}`;
    // Reuse the same durable message ID on retries, including an ambiguous network response.
    const previous = await supabase.from("teacher_messages").select("id,conversation_id,body")
      .eq("id", value.requestId).eq("sender_id", user.id).maybeSingle();
    if (previous.error) return { ok: false, error: "Feedback storage is temporarily unavailable. Please try again." };
    if (previous.data) {
      return previous.data.body === body
        ? { ok: true, reference: previous.data.id, conversationId: previous.data.conversation_id }
        : { ok: false, error: "This feedback reference is already used. Start a new feedback message." };
    }
    if (!rateLimitAllow(`teacher-beta-feedback:${user.id}`, 10, 60 * 60 * 1000)) {
      return { ok: false, error: "You have sent several messages. Please continue in the existing support conversation." };
    }
    const service = createServiceRoleSupabase();
    if (!service) return { ok: false, error: "Support is temporarily unavailable. Please try again later." };
    const administrators = (await listAuthUsersPaginated(service))
      .filter((candidate) => candidate.id !== user.id && isAdmin(candidate));
    if (!administrators.length) return { ok: false, error: "No support administrator is available yet. Please contact the center." };
    const support = await service.from("teacher_profiles").select("user_id")
      .in("user_id", administrators.map((candidate) => candidate.id))
      .eq("directory_visible", true).order("user_id").limit(1).maybeSingle();
    if (support.error || !support.data) return { ok: false, error: "The WKE support inbox is not available yet. Please contact the center." };
    const conversation = await supabase.rpc("get_or_create_teacher_direct_conversation", { p_other_user_id: support.data.user_id });
    if (conversation.error || typeof conversation.data !== "string") {
      return { ok: false, error: "Your support conversation could not be opened. Please try again." };
    }
    const saved = await supabase.from("teacher_messages").insert({
      id: value.requestId, conversation_id: conversation.data, sender_id: user.id, body,
    });
    if (saved.error) {
      if (saved.error.code === "23505") {
        const raced = await supabase.from("teacher_messages").select("id,conversation_id,body")
          .eq("id", value.requestId).eq("sender_id", user.id).maybeSingle();
        if (!raced.error && raced.data?.body === body) {
          return { ok: true, reference: raced.data.id, conversationId: raced.data.conversation_id };
        }
      }
      return { ok: false, error: "Your feedback could not be saved. Please retry with the same reference." };
    }
    revalidatePath("/teacher/messages");
    return { ok: true, reference: value.requestId, conversationId: conversation.data };
  } catch {
    return { ok: false, error: "Feedback is temporarily unavailable. Please try again." };
  }
}
