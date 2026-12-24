import { NextResponse } from "next/server";
import { isAdminSession, isUsingDefaultAdminPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const isAdmin = await isAdminSession();
  return NextResponse.json({
    isAdmin,
    usingDefaultPassword: isUsingDefaultAdminPassword(),
  });
}
