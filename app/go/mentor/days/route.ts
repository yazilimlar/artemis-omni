import { NextResponse, type NextRequest } from "next/server";
import { loadCalendar } from "@/lib/mentor/fetch-calendar";
import { PRIVATE_HEADERS, cookieOf, livePayload, parseRange, signedIn } from "@/lib/mentor/live";

// Calendar days for the MENS page, read from the owner's Google Calendar feeds on the server.
// Answers only to a signed-in session; otherwise 401 and nothing is fetched.
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!signedIn(cookieOf(request))) return NextResponse.json({ error: "signed_out" }, { status: 401, headers: PRIVATE_HEADERS });
  const range = parseRange(request.nextUrl.searchParams.get("from"), request.nextUrl.searchParams.get("to"));
  if (!range) return NextResponse.json({ error: "bad_range" }, { status: 400, headers: PRIVATE_HEADERS });
  const cal = await loadCalendar();
  return NextResponse.json(livePayload(cal, range.from, range.to), { headers: PRIVATE_HEADERS });
}
