import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const path = req.nextUrl.pathname;
  const isAuthPage = path === "/login" || path === "/register";
  const isApiAuth = path.startsWith("/api/auth");
  const isApiRegister = path === "/api/register";
  const isPublicFile =
    path.startsWith("/_next") ||
    path.startsWith("/icons/") ||
    path === "/favicon.ico" ||
    path === "/manifest.json" ||
    path === "/manifest.webmanifest" ||
    path === "/sw.js" ||
    path.startsWith("/offline");

  if (isApiAuth || isApiRegister || isPublicFile) {
    return NextResponse.next();
  }

  const isLoggedIn = !!req.auth;

  if (!isLoggedIn && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api/auth|api/register|_next/static|_next/image|favicon.ico|icons/|manifest.json|manifest.webmanifest|sw.js|offline).*)",
  ],
};