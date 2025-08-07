import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";

export async function GET() {
  try {
    const user = await requireAdmin();
    
    if (user && typeof user === 'object' && 'role' in user) {
      return NextResponse.json(user);
    } else {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 