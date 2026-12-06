import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/mentor/session";
import { CALLBACK_PATH, OAUTH_COOKIE, OAUTH_MS, authUrl, googleConfig, newOAuthState } from "@/lib/mentor/google";

// Start Sign in with Google: a fresh state and PKCE verifier for this browser, then off to Google's own page.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) return NextResponse.redirect(new URL("/go/mentor", request.url), { status: 303, headers: { "Cache-Control": "no-store" } });
  const st = newOAuthState();
  const res = NextResponse.redirect(authUrl(config, new URL(CALLBACK_PATH, request.nextUrl.origin).href, st.state, st.challenge), { status: 303, headers: { "Cache-Control": "no-store" } });
  res.cookies.set(OAUTH_COOKIE, st.cookie, cookieOptions(OAUTH_MS / 1000));
  return res;
}
