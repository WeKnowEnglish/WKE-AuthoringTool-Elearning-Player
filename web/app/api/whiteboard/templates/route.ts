import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isTeacher } from "@/lib/auth/roles";
import type { WhiteboardTemplateConfig } from "@/lib/whiteboard/domain";
import { EMPTY_BACKGROUND } from "@/lib/whiteboard/domain";
import { listTemplates, saveTemplate } from "@/lib/whiteboard/server/persistence";

export async function GET() {
  const auth=await createClient();
  const {data:{user}}=await auth.auth.getUser();
  if(!user?.id||!isTeacher(user))return NextResponse.json({error:"Teacher sign-in required."},{status:403});
  return NextResponse.json({templates:await listTemplates(user.id)});

}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const record = body as {
    userId?: string;
    template?: WhiteboardTemplateConfig;
  };
  const auth=await createClient();
  const {data:{user}}=await auth.auth.getUser();
  if(!user?.id||!isTeacher(user))return NextResponse.json({error:"Teacher sign-in required."},{status:403});
  if (!record.template) return NextResponse.json({error:"template required."},{status:400});
  const userId=user.id;

  const template: WhiteboardTemplateConfig = {
    ...record.template,
    background: record.template.background ?? EMPTY_BACKGROUND,
    settings: record.template.settings ?? {},
    stampPackId: record.template.stampPackId || "default",
  };

  const saved = await saveTemplate(userId, template);
  return NextResponse.json({ template: saved });
}
