import { type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api/r2 (R2 proxy routes — let game assets through without session check)
     * - sw.js, uv, scramjet, controller, baremux, libcurl, ~ (web proxy service worker & assets)
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap\\.xml|robots\\.txt|sw\\.js|api/r2|uv/|scramjet/|controller/|baremux/|libcurl/|~/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
