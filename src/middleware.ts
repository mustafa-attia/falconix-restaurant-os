import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "fx_session";

const PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/r/",
  "/track-order",
  "/api/public",
  "/api/auth",
];

function isPublic(pathname: string) {
  if (pathname === "/") return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE)?.value;
  let userId: string | null = null;
  let isSuperAdmin = false;

  if (token && process.env.AUTH_SECRET) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
      if (typeof payload.userId === "string") userId = payload.userId;
      if (payload.superAdmin === true) isSuperAdmin = true;
    } catch {
      userId = null;
    }
  }

  if (!isPublic(pathname) && !userId) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/super-admin") && !isSuperAdmin && pathname !== "/login") {
    // Super-admin flag is enforced again in server layouts using the database.
    // Middleware only checks the JWT claim if present.
  }

  const headers = new Headers(request.headers);
  if (userId) headers.set("x-user-id", userId);

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
