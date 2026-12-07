import "server-only";

import type { TeacherTier } from "@/lib/auth/roles";
import { sendResendEmail, type SendEmailResult } from "@/lib/email/resend";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServerEnv } from "@/lib/env/supabase-server";
import { authCallbackRedirectUrl } from "@/lib/auth/auth-email-redirect";

export type TeacherWelcomeEmailInput = {
  fullName: string;
  email: string;
  tier: TeacherTier;
  invitationUrl: string;
};

function tierBlurb(tier: TeacherTier): { title: string; lines: string[] } {
  if (tier === "light") {
    return {
      title: "Teacher Light",
      lines: [
        "With Teacher Light you can:",
        "- Create classes and share join codes",
        "- Build word packs and pack quizzes",
        "- Upload media and publish grammar posters",
        "- Assign homework and see simple completion counts",
        "",
        "Live hosting (Virtual Classroom, Live Game, and in-class live tools) is available on Teacher Plus.",
      ],
    };
  }
  return {
    title: "Teacher Plus",
    lines: [
      "With Teacher Plus you can use the full teacher portal, including live classroom tools",
      "(Virtual Classroom, Live Game, whiteboards, and related host features).",
    ],
  };
}

export function buildTeacherWelcomeEmail(input: TeacherWelcomeEmailInput): {
  subject: string;
  text: string;
} {
  const membership = tierBlurb(input.tier);
  const name = input.fullName.trim() || "there";

  return {
    subject: `Welcome to We Know English — your ${membership.title} account`,
    text: [
      `Hi ${name},`,
      "",
      'Teacher Brady here. I am so glad you have decided to join the We Know English community. I know that you and your students will love our programs.',
      "",
      `I have approved your teacher account. You have been added as ${membership.title}.`,
      "",
      ...membership.lines,
      "",
      "Accept your secure invitation and choose your password:",
      input.invitationUrl,
      "",
      `Email: ${input.email}`,
      "",
      "This link is personal, expires automatically, and can only be used once.",
      "If it expires, ask us to send a new invitation.",
      "",
      "If you have any trouble signing in, reply to this email and I will help you out.",
      "",
      "Teacher Brady — We Know English",
    ].join("\n"),
  };
}

export async function sendTeacherWelcomeEmail(
  input: TeacherWelcomeEmailInput,
): Promise<SendEmailResult> {
  // Legacy invitations must work with the same configured Auth email service as
  // Beta signup. An isolated implicit client avoids binding the teacher's link
  // to the administrator's browser through a PKCE verifier.
  if (!process.env.RESEND_API_KEY?.trim()) {
    const { url, anonKey } = getSupabaseServerEnv();
    if (!url || !anonKey) return { ok: false, error: "Account email is temporarily unavailable." };
    const auth = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, flowType: "implicit" },
    });
    try {
      const { error } = await auth.auth.resetPasswordForEmail(input.email, { redirectTo: authCallbackRedirectUrl("/teacher/set-password") });
      return error ? { ok: false, error: error.message } : { ok: true, providerMessageId: null };
    } catch {
      return { ok: false, error: "Account email could not be sent. Please try again." };
    }
  }
  if (!input.invitationUrl) return { ok: false, error: "A secure invitation link could not be prepared." };
  const { subject, text } = buildTeacherWelcomeEmail(input);
  const replyTo = process.env.TEACHER_ACCESS_NOTIFICATION_EMAIL?.trim();
  return sendResendEmail({
    to: input.email,
    subject,
    text,
    replyTo,
  });
}

/** Admin alert when someone submits the public access request form. */
export async function sendTeacherAccessAdminNotification(input: {
  requestId?: string;
  fullName: string;
  email: string;
  school: string;
  reason: string;
  attributionLines?: string[];
}): Promise<SendEmailResult> {
  const to = process.env.TEACHER_ACCESS_NOTIFICATION_EMAIL?.trim();
  if (!to) {
    return { ok: false, error: "TEACHER_ACCESS_NOTIFICATION_EMAIL is not configured." };
  }

  return sendResendEmail({
    to,
    replyTo: input.email,
    subject: `Teacher access request: ${input.fullName}`,
    text: [
      "A teacher requested access to the We Know English teacher portal.",
      "",
      `Name: ${input.fullName}`,
      `Email: ${input.email}`,
      `School/organization: ${input.school}`,
      `Request ID: ${input.requestId ?? "not stored"}`,
      "",
      "How they plan to use the portal:",
      input.reason,
      "",
      ...(input.attributionLines ?? []),
      "Review the request in Teacher → Admin → Requests before creating an account.",
    ].join("\n"),
  });
}
