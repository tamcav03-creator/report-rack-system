import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteDocument, getDocumentById, updateDocument } from "@/lib/store";
import type { DocumentFormPayload } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const doc = await getDocumentById(id);
    if (!doc) {
      return NextResponse.json({ error: "ไม่พบเอกสารนี้ในระบบ" }, { status: 404 });
    }
    return NextResponse.json({ document: doc });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถดึงข้อมูลเอกสารได้" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const body = (await req.json()) as DocumentFormPayload;
    const updated = await updateDocument(id, {
      ...body,
      fiscal_year: Number(body.fiscal_year),
      file_size: Number(body.file_size || 0),
    });
    return NextResponse.json({ document: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถแก้ไขเอกสารได้" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await context.params;
    await deleteDocument(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถลบเอกสารได้" },
      { status: 400 }
    );
  }
}
