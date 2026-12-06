import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, SESSION_MS, configuredPassword, cookieOptions, issueSession, passwordMatches } from "@/lib/mentor/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST only. A wrong password waits about a second before answering, to slow guessing.
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const password = configuredPassword();
  const ok = passwordMatches(form?.get("password"), password);
  const target = new URL(ok ? "/go/mentor" : "/go/mentor?e=1", request.url);
  if (!ok || !password) {
    await new Promise((r) => setTimeout(r, 900));
    return NextResponse.redirect(target, { status: 303, headers: { "Cache-Control": "no-store" } });
  }
  const res = NextResponse.redirect(target, { status: 303, headers: { "Cache-Control": "no-store" } });
  res.cookies.set(COOKIE_NAME, issueSession(password), cookieOptions(SESSION_MS / 1000));
  return res;
}
