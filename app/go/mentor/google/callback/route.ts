import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, SESSION_MS, cookieOptions } from "@/lib/mentor/session";
import { CALLBACK_PATH, OAUTH_COOKIE, TOKEN_COOKIE, allowedEmail, checkOAuthState, exchangeCode, googleConfig, idClaims, issueGoogleSession, sealToken, sessionExpiry } from "@/lib/mentor/google";

// Google sends the browser back here. The state must match the one this browser started; the code is swapped for
// tokens on the server; only an address on MENTOR_GOOGLE_EMAILS gets a session. Every failure lands on the gate.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const back = (request: NextRequest, e: string | null) => {
  const res = NextResponse.redirect(new URL(e ? `/go/mentor?e=${e}` : "/go/mentor", request.url), { status: 303, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  res.cookies.set(OAUTH_COOKIE, "", cookieOptions(0));
  return res;
};

export async function GET(request: NextRequest) {
  const config = googleConfig();
  const q = request.nextUrl.searchParams;
  const verifier = checkOAuthState(request.cookies.get(OAUTH_COOKIE)?.value, q.get("state"));
  const code = q.get("code");
  if (!config || !verifier || !code || q.get("error")) return back(request, "g1");
  const tokens = await exchangeCode(config, code, verifier, new URL(CALLBACK_PATH, request.nextUrl.origin).href);
  if (!tokens) return back(request, "g1");
  const email = allowedEmail(idClaims(tokens.idToken), config);
  if (!email) {
    await new Promise((r) => setTimeout(r, 900));
    return back(request, "g2");
  }
  const res = back(request, null);
  const session = issueGoogleSession(config);
  res.cookies.set(COOKIE_NAME, session, cookieOptions(SESSION_MS / 1000));
  // the token belongs to this sign-in only: sealed with its account and this session's expiry; a sign-in without one clears any old token
  if (tokens.refreshToken) res.cookies.set(TOKEN_COOKIE, sealToken(config, tokens.refreshToken, email, sessionExpiry(session)!), cookieOptions(SESSION_MS / 1000));
  else res.cookies.set(TOKEN_COOKIE, "", cookieOptions(0));
  return res;
}
