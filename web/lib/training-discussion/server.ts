import "server-only";
import type { User } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { z } from "zod";
import { isAdmin, isTeacher, mustChangePassword } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { rateLimitAllow } from "@/lib/rate-limit";
import {
  isTrainingDiscussionPrompt, TRAINING_DISCUSSION_MAX_BODY, TRAINING_DISCUSSION_MAX_NAME,
  type AdminDiscussionResponse, type DiscussionEnvironment, type DiscussionStatus,
  type PublicDiscussion, type TrainingDiscussionPrompt,
} from "./prompts";

type Actor = Pick<User, "id" | "email" | "email_confirmed_at" | "app_metadata">;
type ActorSession = { verifiedActor: Actor | null; viewer: PublicDiscussion["viewer"] };
export async function discussionActor(): Promise<ActorSession> {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user?.id) return { verifiedActor: null, viewer: "anonymous" };
    if (!user.email_confirmed_at) return { verifiedActor: null, viewer: "reader" };
    return { verifiedActor: user, viewer: isTeacher(user) && !mustChangePassword(user) ? "teacher" : "reader" };
  } catch { return { verifiedActor: null, viewer: "anonymous" }; }
}

export function canModerateDiscussion(session: ActorSession): boolean {
  return session.viewer === "teacher" && isAdmin(session.verifiedActor);
}

function knownPublicHost(value: string | undefined | null): "production" | "preview" | null {
  if (!value) return null;
  try {
    const actual = value.split(",")[0].trim();
    const host = new URL(actual.includes("://") ? actual : "https://" + actual).hostname;
    if (host === "weknowenglish.online" || host === "www.weknowenglish.online") return "production";
    if (host === "preview.weknowenglish.online") return "preview";
  } catch { /* invalid request host */ }
  return null;
}
function isLocal(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const actual = value.split(",")[0].trim();
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(actual.includes("://") ? actual : "http://" + actual).hostname);
  } catch { return false; }
}
/** Never trust an environment from the JSON body or source attribution. Existing
 * configured deploy origin and actual recognized site hosts must not conflict.
 * Unknown hosts fail closed; loopback fixtures are isolated in QA. */
export function discussionEnvironment(request: Request, configured = process.env.APP_ORIGIN?.trim() || process.env.NEXT_PUBLIC_APP_ORIGIN?.trim()): DiscussionEnvironment | null {
  const hosts = [request.headers.get("x-forwarded-host"), request.headers.get("host"), request.url];
  const configuredSite = knownPublicHost(configured);
  const recognized = new Set(hosts.map(knownPublicHost).filter(Boolean));
  if (configured && !configuredSite) {
    if (!isLocal(configured) || recognized.size > 0) return null;
    return hosts.some(isLocal) ? "qa" : null;
  }
  if (configuredSite) recognized.add(configuredSite);
  if (recognized.size > 1) return null;
  if (recognized.size === 1) return [...recognized][0] ?? null;
  return hosts.some(isLocal) ? "qa" : null;
}
export function sameOriginDiscussion(request: Request, environment: DiscussionEnvironment): boolean {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin || (fetchSite && fetchSite !== "same-origin")) return false;
  const originEnv = knownPublicHost(origin) ?? (isLocal(origin) ? "qa" : null);
  if (originEnv !== environment) return false;
  try {
    if (origin === new URL(request.url).origin) return true;
    const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    return Boolean(host && proto && /^https?$/.test(proto) && /^[a-zA-Z0-9.:-]+$/.test(host) && origin === new URL(proto + "://" + host).origin);
  } catch { return false; }
}

const hasContacts = (value: string) =>
  /(?:https?:\/\/|www\.|[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}|\b[\p{L}\p{N}-]+\.(?:com|net|org|edu|io|vn|co|me|online|test)\b)/iu.test(value) ||
  /(?:\+?\d[\s().-]*){7,}/.test(value);
const text = z.string().max(TRAINING_DISCUSSION_MAX_BODY).transform(v => v.normalize("NFC").replace(/\r\n?/g,"\n").trim())
  .refine(v => v.length >= 12 && v.length <= TRAINING_DISCUSSION_MAX_BODY && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/.test(v) && !hasContacts(v));
const alias = z.string().max(TRAINING_DISCUSSION_MAX_NAME).transform(v => v.normalize("NFC").trim())
  .refine(v => v.length >= 2 && v.length <= TRAINING_DISCUSSION_MAX_NAME && /^[\p{L}\p{N}][\p{L}\p{N} ._'’\-]+$/u.test(v) && !hasContacts(v));
const promptSchema = z.string().refine(isTrainingDiscussionPrompt);
const submitSchema = z.object({ action: z.literal("submit"), promptId: promptSchema, displayName: alias, response: text, publicConsent: z.literal(true) }).strict();
const withdrawSchema = z.object({ action: z.literal("withdraw"), promptId: promptSchema }).strict();
export const discussionMutationSchema = z.discriminatedUnion("action", [submitSchema, withdrawSchema]);
export const moderationSchema = z.object({ id: z.string().uuid(), action: z.enum(["approve", "reject"]) }).strict();

const statuses: ReadonlyArray<DiscussionStatus> = ["pending","approved","rejected","withdrawn"];
export async function getDiscussion(environment: DiscussionEnvironment, prompt: TrainingDiscussionPrompt, actor: ActorSession): Promise<PublicDiscussion | null> {
  try {
    const service = createServiceRoleSupabase();
    if (!service) return null;
    const { data, error } = await service.rpc("get_teacher_training_discussion", {
      p_environment: environment, p_prompt: prompt, p_viewer: actor.verifiedActor?.id ?? null,
    }).abortSignal(AbortSignal.timeout(6000));
    if (error || !data || !Array.isArray(data.responses)) return null;
    // Explicit projection on both SQL and server; no record/account identifiers.
    const responses = data.responses.flatMap((row: unknown) => {
      if (!row || typeof row !== "object" || !("displayName" in row) || !("response" in row) || typeof row.displayName !== "string" || typeof row.response !== "string") return [];
      return [{ displayName: row.displayName, response: row.response }];
    });
    return { responses, ownStatus: actor.verifiedActor && statuses.includes(data.ownStatus) ? data.ownStatus : null, viewer: actor.viewer };
  } catch { return null; }
}

export async function allowedDiscussionMutation(actorId: string, environment: DiscussionEnvironment) {
  const key = createHash("sha256").update(environment + ":" + actorId).digest("hex");
  return rateLimitAllow("teacher-training-discussion:" + key, 8, 60_000);
}
export async function submitDiscussion(environment: DiscussionEnvironment, actorId: string, input: z.infer<typeof submitSchema>) {
  try {
    const service = createServiceRoleSupabase();
    if (!service) return "unavailable";
    const { data,error } = await service.rpc("submit_teacher_training_discussion", {
      p_environment: environment, p_prompt: input.promptId, p_actor: actorId, p_name: input.displayName, p_response: input.response, p_consent: input.publicConsent,
    }).abortSignal(AbortSignal.timeout(6000));
    return !error && ["created","duplicate","rate_limited","invalid"].includes(data) ? data as "created" | "duplicate" | "rate_limited" | "invalid" : "unavailable";
  } catch { return "unavailable"; }
}
export async function withdrawDiscussion(environment: DiscussionEnvironment, actorId: string, prompt: TrainingDiscussionPrompt) {
  try {
    const service = createServiceRoleSupabase();
    if (!service) return null;
    const { data,error } = await service.rpc("withdraw_teacher_training_discussion", { p_environment:environment,p_prompt:prompt,p_actor:actorId }).abortSignal(AbortSignal.timeout(6000));
    return error || typeof data !== "boolean" ? null : data;
  } catch { return null; }
}
export async function getReviewQueue(environment: DiscussionEnvironment): Promise<AdminDiscussionResponse[] | null> {
  try {
    const service = createServiceRoleSupabase();
    if (!service) return null;
    const { data,error } = await service.rpc("review_teacher_training_discussions", { p_environment:environment }).abortSignal(AbortSignal.timeout(6000));
    if (error || !Array.isArray(data)) return null;
    const schema = z.object({ id:z.string().uuid(),promptId:promptSchema,displayName:z.string(),response:z.string(),status:z.enum(["pending","approved"]) });
    return data.flatMap(row => {
      const result = schema.safeParse(row);
      return result.success && isTrainingDiscussionPrompt(result.data.promptId) ? [{ ...result.data, promptId:result.data.promptId }] : [];
    });
  } catch { return null; }
}
export async function moderateDiscussion(environment: DiscussionEnvironment, id: string, adminId: string, action: "approve" | "reject") {
  try {
    const service = createServiceRoleSupabase();
    if (!service) return null;
    const { data,error } = await service.rpc("moderate_teacher_training_discussion", { p_environment:environment,p_id:id,p_admin:adminId,p_action:action }).abortSignal(AbortSignal.timeout(6000));
    return error || typeof data !== "boolean" ? null : data;
  } catch { return null; }
}
