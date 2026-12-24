import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { importBackupData } from "@/lib/store";
import type { BackupPayload } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await req.json()) as BackupPayload;
    const summary = await importBackupData(body);
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "นำเข้าไฟล์สำรองไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
