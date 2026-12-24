import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteCategoryWithReassign, updateCategory } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = await updateCategory(id, {
      name: body?.name !== undefined ? String(body.name) : undefined,
      color: body?.color !== undefined ? String(body.color) : undefined,
    });
    return NextResponse.json({ category: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถแก้ไขหมวดหมู่ได้" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const reassignTo = req.nextUrl.searchParams.get("reassignTo") ?? undefined;
    const result = await deleteCategoryWithReassign(id, reassignTo);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ไม่สามารถลบหมวดหมู่ได้";
    const status = message.includes("กรุณาเลือกหมวดหมู่ปลายทาง") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
