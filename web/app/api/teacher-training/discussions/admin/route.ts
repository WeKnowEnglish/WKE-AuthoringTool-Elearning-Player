import { canModerateDiscussion, discussionActor, discussionEnvironment, getReviewQueue, moderateDiscussion, moderationSchema, sameOriginDiscussion } from "@/lib/training-discussion/server";
import { discussionReply, readDiscussionJson } from "@/lib/training-discussion/http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const unavailable=()=>discussionReply({error:"Discussion moderation is temporarily unavailable."},503);
export async function GET(request:Request){
  const session=await discussionActor();
  if(!canModerateDiscussion(session))return discussionReply({error:"Admin access required."},403);
  const environment=discussionEnvironment(request);
  if(!environment)return discussionReply({error:"Discussion environment not recognized."},403);
  const items=await getReviewQueue(environment);
  return items===null?unavailable():discussionReply({items,environment});
}
export async function POST(request:Request){
  const environment=discussionEnvironment(request);
  if(!environment || !sameOriginDiscussion(request,environment))return discussionReply({error:"Please use this website for moderation."},403);
  const session=await discussionActor();
  if(!session.verifiedActor || !canModerateDiscussion(session))return discussionReply({error:"Admin access required."},403);
  const json=await readDiscussionJson(request);
  if(!json.ok)return discussionReply({error:"Invalid moderation request."},json.status);
  const parsed=moderationSchema.safeParse(json.value);
  if(!parsed.success)return discussionReply({error:"Invalid moderation request."},400);
  const result=await moderateDiscussion(environment,parsed.data.id,session.verifiedActor.id,parsed.data.action);
  return result===null?unavailable():result?discussionReply({ok:true}):discussionReply({error:"Response changed or was withdrawn. Refresh the queue."},409);
}
