import { NextResponse } from "next/server";
export async function POST(_request?: Request, _context?: unknown) { return NextResponse.json({error:"This older live activity is read-only. Use the native classroom or saved activity archive."},{status:410}); }
