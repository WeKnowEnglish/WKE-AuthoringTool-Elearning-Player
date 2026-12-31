import {
  allowedDiscussionMutation, discussionActor, discussionEnvironment, discussionMutationSchema,
  getDiscussion, sameOriginDiscussion, submitDiscussion, withdrawDiscussion,
} from "@/lib/training-discussion/server";
import { discussionReply, readDiscussionJson } from "@/lib/training-discussion/http";
import { isTrainingDiscussionPrompt } from "@/lib/training-discussion/prompts";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const unavailable = () => discussionReply({ error:"Discussion is temporarily unavailable. Your private lesson work is unaffected." },503);

export async function GET(request: Request) {
  const environment=discussionEnvironment(request);
  const prompt=new URL(request.url).searchParams.get("prompt");
  if(!environment || !isTrainingDiscussionPrompt(prompt)) return discussionReply({error:"Discussion not found."},404);
  const result=await getDiscussion(environment,prompt,await discussionActor());
  return result ? discussionReply(result) : unavailable();
}
export async function POST(request: Request) {
  const environment=discussionEnvironment(request);
  if(!environment || !sameOriginDiscussion(request,environment)) return discussionReply({error:"Please use this website to post or withdraw."},403);
  const json=await readDiscussionJson(request);
  if(!json.ok)return discussionReply({error:"Invalid discussion request."},json.status);
  const parsed=discussionMutationSchema.safeParse(json.value);
  if(!parsed.success || !isTrainingDiscussionPrompt(parsed.data.promptId))return discussionReply({error:"Use a short name and 12–600 characters of teaching discussion, with no personal contacts or links. Public sharing permission is required."},400);
  const session=await discussionActor();
  if(!session.verifiedActor) return discussionReply({error:"Sign in with a verified account."},401);
  if(parsed.data.action==="submit") {
    if(session.viewer!=="teacher")return discussionReply({error:"Only active, verified teacher accounts can submit a public response."},403);
    if(!await allowedDiscussionMutation(session.verifiedActor.id,environment))return discussionReply({error:"Too many attempts. Please wait a minute."},429);
    const result=await submitDiscussion(environment,session.verifiedActor.id,parsed.data);
    if(result==="created")return discussionReply({ok:true});
    if(result==="duplicate")return discussionReply({error:"You already have a response for this discussion. Check its status or withdraw it."},409);
    if(result==="rate_limited")return discussionReply({error:"Please wait ten seconds before submitting to another discussion."},429);
    if(result==="invalid")return discussionReply({error:"Public sharing permission is required."},400);
    return unavailable();
  }
  // Withdrawal is allowed for the authenticated owner, even if their teacher access
  // was suspended later. No caller-provided account or response ID is accepted.
  const result=await withdrawDiscussion(environment,session.verifiedActor.id,parsed.data.promptId);
  return result===null?unavailable():result?discussionReply({ok:true}):discussionReply({error:"You do not have a response to withdraw."},404);
}
