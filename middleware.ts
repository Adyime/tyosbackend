import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./lib/auth";

interface UserWithAdmin {
  id: string;
  email: string;
  name: string;
  role?: string;
  admin?: boolean;
}

const ALLOWED_ORIGINS = [
  process.env.CORS_ORIGIN || "http://localhost:3001","http://localhost:3000"
];

export async function middleware(request: NextRequest) {
  const res = NextResponse.next();
  const origin = request.headers.get("origin");

  // CORS headers
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.headers.set("Access-Control-Allow-Origin", origin);
  }

  res.headers.set("Access-Control-Allow-Credentials", "true");
  res.headers.set(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,DELETE,OPTIONS"
  );
  res.headers.set(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  // Handle preflight requests
  if (request.method === "OPTIONS") {
    return res;
  }



  return res;
}

export const config = {
  matcher: [
    // Match all admin routes
    "/admin/:path*",
    // Match API routes that need CORS
    "/api/:path*",
  ],
};
