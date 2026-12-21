import { NextResponse } from "next/server";
import { getActiveLiveSessionForStudentClass, listActiveLiveSessionsForStudent } from "@/lib/data/student-live";

export async function GET(request: Request) {
  const classId = new URL(request.url).searchParams.get("classId");
  const session = classId ? await getActiveLiveSessionForStudentClass(classId) : null;
  const sessions = classId ? (session ? [session] : []) : await listActiveLiveSessionsForStudent();
  return NextResponse.json({ sessions }, { headers: { "Cache-Control": "private, no-store" } });
}
