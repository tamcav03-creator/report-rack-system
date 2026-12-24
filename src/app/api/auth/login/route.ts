import { NextRequest, NextResponse } from "next/server";
import {
  attachAdminCookie,
  isUsingDefaultAdminPassword,
  verifyAdminPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const password = String(body?.password ?? "");

    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: "รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง" },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      isAdmin: true,
      usingDefaultPassword: isUsingDefaultAdminPassword(),
    });
    return attachAdminCookie(res);
  } catch {
    return NextResponse.json(
      { error: "ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่" },
      { status: 400 }
    );
  }
}
