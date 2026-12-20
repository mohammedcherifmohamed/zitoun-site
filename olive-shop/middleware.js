import { NextResponse } from "next/server";
import { checkAuth, verifySessionToken, COOKIE_NAME } from "./lib/auth";

export async function middleware(req) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (await verifySessionToken(token)) return NextResponse.next();
  if (checkAuth(req.headers.get("authorization"))) return NextResponse.next();

  const loginUrl = new URL("/login", req.url);
  return NextResponse.redirect(loginUrl);
}

export const config = { matcher: ["/dashboard/:path*"] };
