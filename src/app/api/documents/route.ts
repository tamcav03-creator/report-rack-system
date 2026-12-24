import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createDocument, getDocuments } from "@/lib/store";
import type { DocumentFormPayload } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const yearParam = sp.get("year");
    const year =
      yearParam && yearParam !== "all" ? Number(yearParam) : ("all" as const);
    const categoryId = sp.get("categoryId") || "all";
    const status = sp.get("status") || "all";
    const search = sp.get("search") || "";

    const documents = await getDocuments({
      year: year === "all" || Number.isNaN(year) ? "all" : year,
      categoryId,
      status,
      search,
    });

    return NextResponse.json({ documents });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถดึงข้อมูลเอกสารได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await req.json()) as DocumentFormPayload;
    const created = await createDocument({
      ...body,
      fiscal_year: Number(body.fiscal_year),
      file_size: Number(body.file_size || 0),
    });
    return NextResponse.json({ document: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถบันทึกเอกสารได้" },
      { status: 400 }
    );
  }
}
