import { NextResponse, type NextRequest } from "next/server";

/**
 * Renamed from `middleware` in Next.js 16 — same mechanism, clearer name.
 *
 * This is only an *optimistic* gate: it checks for the presence of a session
 * cookie to bounce anonymous users away from /admin without a round trip. It
 * deliberately does not verify the cookie or read roles — the Next.js docs are
 * explicit that proxy is not a session/authorization solution. The real check
 * happens in the admin layout, close to the data.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const hasSession = request.cookies.has("mahika_session");

  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!hasSession) {
      const url = new URL("/admin/login", request.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
  }

  // Already signed in? Skip the login form.
  if (pathname === "/admin/login" && hasSession) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  if (pathname.startsWith("/account") && !hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
