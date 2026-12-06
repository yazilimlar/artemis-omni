import { NextResponse, type NextRequest } from "next/server";
import { PRIVATE_HEADERS, cookieOf, signedIn } from "@/lib/mentor/live";
import { MENS_ANATOMY_JSON } from "@/lib/mentor/mens/anatomy.generated";

// Anatomy meshes for the MENS Sport view (Z-Anatomy / BodyParts3D derived data, CC BY-SA 4.0).
// Loaded only when Sport opens, so the first page stays small. Signed-in sessions only, like the rest of /go/mentor.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!signedIn(cookieOf(request))) return NextResponse.json({ error: "signed_out" }, { status: 401, headers: PRIVATE_HEADERS });
  return new NextResponse(MENS_ANATOMY_JSON, {
    headers: { ...PRIVATE_HEADERS, "Cache-Control": "private, max-age=86400", "Content-Type": "application/json; charset=utf-8" },
  });
}
