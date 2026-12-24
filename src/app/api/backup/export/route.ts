import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { exportBackupData } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const payload = await exportBackupData();
    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="report-rack-backup-${dateStamp}.json"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ส่งออกข้อมูลสำรองไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
