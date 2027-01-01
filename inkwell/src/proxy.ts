import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: it looks for the cookie without verifying it. Pages,
// actions and route handlers verify the session through `src/lib/auth`.
const SESSION_COOKIE = "__session";
// /privacy is linked from the extension's store listing, so it must be public.
// /welcome is the public home page (F32), shown at "/".
const PUBLIC_PATHS = ["/login", "/privacy", "/welcome"];
// A public wishlist link (8.2f) opens with no sign-in; its page checks the token.
const PUBLIC_PREFIXES = ["/wishlist/"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (!request.cookies.has(SESSION_COOKIE)) {
    // "/" is the dashboard once signed in, and the public home page before.
    if (pathname === "/") return NextResponse.rewrite(new URL("/welcome", request.url));
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  // API routes do their own auth (they also accept API tokens).
  matcher: ["/((?!api|_next/static|_next/image|favicon[.]ico|.*[.][a-zA-Z0-9]+$).*)"],
};
