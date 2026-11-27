import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/constants";

export function middleware(request: NextRequest) {
  // With a deployed cross-origin API the auth cookie lives on the API's domain,
  // so it is not visible here. The client-side auth provider calls /auth/me
  // (which sends the cookie) and redirects when the session is missing.
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  // Cookies ignore ports but not hostnames: localhost:3000 and localhost:4000
  // share cookies, while Vercel and Render do not.
  const apiHostname = apiUrl ? new URL(apiUrl).hostname : null;
  if (apiHostname && apiHostname !== request.nextUrl.hostname) {
    return NextResponse.next();
  }

  const isLoggedIn = Boolean(request.cookies.get(AUTH_COOKIE_NAME)?.value);
  const isLoginPage = request.nextUrl.pathname === "/login";

  if (!isLoggedIn && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isLoggedIn && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/leads";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/leads/:path*", "/assistant/:path*", "/login"],
};
