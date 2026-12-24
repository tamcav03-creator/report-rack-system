import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createFiscalYear, getFiscalYears } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const years = await getFiscalYears();
    return NextResponse.json({ years });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถดึงข้อมูลปีงบประมาณได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await req.json();
    const year = Number(body?.year);
    const created = await createFiscalYear(year);
    return NextResponse.json({ year: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ไม่สามารถเพิ่มปีงบประมาณได้" },
      { status: 400 }
    );
  }
}
