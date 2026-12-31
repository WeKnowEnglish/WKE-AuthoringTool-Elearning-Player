import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { TrainingDiscussionReview } from "@/components/teacher/admin/TrainingDiscussionReview";
import { canModerateDiscussion, discussionActor } from "@/lib/training-discussion/server";
import { redirect } from "next/navigation";

export const metadata={title:"Teacher training discussions — Admin",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

export default async function AdminTrainingDiscussionsPage(){
  if(!canModerateDiscussion(await discussionActor()))redirect("/teacher/admin");
  return <>
    <div>
      <h1 className="text-2xl font-bold text-neutral-900">Teacher training discussions</h1>
      <p className="mt-1 text-sm text-neutral-600">Review explicitly consented teacher responses. Private lesson drafts are never submitted automatically.</p>
    </div>
    <AdminSubnav active="training-discussions" />
    <TrainingDiscussionReview />
  </>;
}
