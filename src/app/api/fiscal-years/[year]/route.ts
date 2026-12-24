import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteFiscalYear } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ year: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { year: rawYear } = await context.params;
    const year = Number(rawYear);
    if (!Number.isInteger(year)) {
      return NextResponse.json({ error: "รหัสปีงบประมาณไม่ถูกต้อง" }, { status: 400 });
    }
    await deleteFiscalYear(year);
    return NextResponse.json({ ok: true, deletedYear: year });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ไม่สามารถลบปีงบประมาณได้";
    const status = message.includes("ยังมีเอกสารผูกอยู่") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
