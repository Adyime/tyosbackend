import { NextResponse } from "next/server";
import { auth } from "./auth";
import { headers } from "next/headers";

export async function getAuthUser() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    
    if (!session) {
      return null;
    }
    
    return session.user;
  } catch (error) {
    console.error("Auth error:", error);
    return null;
  }
}

export async function requireAuth() {
  const user = await getAuthUser();
  
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }
  
  return user;
}

export async function requireAdmin() {
  const user = await getAuthUser();
  
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }
  
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden - Admin access required" },
      { status: 403 }
    );
  }
  
  return user;
}

export function createAuthResponse(error: string, status: number = 401) {
  return NextResponse.json({ error }, { status });
}

export function createSuccessResponse(data: Record<string, unknown>, status: number = 200) {
  return NextResponse.json(data, { status });
} 