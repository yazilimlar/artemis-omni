import { NextResponse, type NextRequest } from "next/server";
import { APP_CSP, PRIVATE_HEADERS, cookieOf, signedIn } from "@/lib/mentor/live";
import { MENS_APP_HTML } from "@/lib/mentor/mens/app-html.generated";

// The MENS page (v0.6), shown inside /go/mentor once the password has been accepted.
// Without a valid session this answers with a redirect to the password box and sends none of the page.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!signedIn(cookieOf(request))) return NextResponse.redirect(new URL("/go/mentor", request.url), { status: 303, headers: PRIVATE_HEADERS });
  return new NextResponse(MENS_APP_HTML, {
    headers: { ...PRIVATE_HEADERS, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": APP_CSP, "X-Frame-Options": "SAMEORIGIN" },
  });
}
