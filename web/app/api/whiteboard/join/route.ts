import { NextResponse } from "next/server";

/** The anonymous legacy pilot is retired. Signed-in classroom access only. */
export async function POST() {
  return NextResponse.json({error:"This old guest board has retired. Sign in and join your classroom."}, {status:410});
}
