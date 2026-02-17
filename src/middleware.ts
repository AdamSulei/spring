import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Routes that don't require authentication
const publicRoutes = ["/auth/login", "/auth/signup", "/auth/forgot-password", "/auth/callback"];

// Routes that are for unauthenticated users only (redirect to home if logged in)
const authOnlyRoutes = ["/auth/login", "/auth/signup", "/auth/forgot-password"];

/**
 * Add security headers to response (OWASP best practices)
 */
function addSecurityHeaders(response: NextResponse): NextResponse {
  // Prevent MIME type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");
  // Prevent clickjacking
  response.headers.set("X-Frame-Options", "DENY");
  // Enable XSS filter (legacy browsers)
  response.headers.set("X-XSS-Protection", "1; mode=block");
  // Referrer policy - don't leak full URL
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Permissions policy - restrict browser features
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // CSRF check for API mutating requests
  if (pathname.startsWith("/api/") && ["POST", "PATCH", "PUT", "DELETE"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== host) {
          return NextResponse.json(
            { error: "בקשה חשודה - CSRF rejected" },
            { status: 403 }
          );
        }
      } catch {
        // Invalid origin header - reject
        return NextResponse.json(
          { error: "בקשה חשודה - Invalid origin" },
          { status: 403 }
        );
      }
    }
    // If no origin header (e.g., server-to-server), allow through (API key auth handles this)
    const response = NextResponse.next();
    return addSecurityHeaders(response);
  }

  // Update session (refresh tokens if needed)
  const { user, response } = await updateSession(request);

  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route));
  const isAuthOnlyRoute = authOnlyRoutes.some((route) => pathname.startsWith(route));

  // If user is logged in and tries to access auth pages, redirect to home
  if (user && isAuthOnlyRoute) {
    const redirectResponse = NextResponse.redirect(new URL("/", request.url));
    return addSecurityHeaders(redirectResponse);
  }

  // If user is NOT logged in and tries to access a protected route, redirect to login
  if (!user && !isPublicRoute) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const redirectResponse = NextResponse.redirect(loginUrl);
    return addSecurityHeaders(redirectResponse);
  }

  return addSecurityHeaders(response);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
