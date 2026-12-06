import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, cookieOptions } from "@/lib/mentor/session";
import { TOKEN_COOKIE } from "@/lib/mentor/google";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const res = NextResponse.redirect(new URL("/go/mentor", request.url), { status: 303, headers: { "Cache-Control": "no-store" } });
  res.cookies.set(COOKIE_NAME, "", cookieOptions(0));
  res.cookies.set(TOKEN_COOKIE, "", cookieOptions(0)); // the Google token goes with the session
  return res;
}
