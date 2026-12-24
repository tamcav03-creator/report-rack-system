import { NextResponse } from "next/server";
import { getActiveStorageMode, getCategories, getDocuments, getFiscalYears } from "@/lib/store";
import { getSupabaseDiagnostics } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = getActiveStorageMode();
  const supabase = getSupabaseDiagnostics();

  try {
    const [years, categories, documents] = await Promise.all([
      getFiscalYears(),
      getCategories(),
      getDocuments(),
    ]);

    return NextResponse.json({
      ok: true,
      mode,
      supabase,
      counts: {
        fiscal_years: years.length,
        categories: categories.length,
        documents: documents.length,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode,
        supabase,
        error: err instanceof Error ? err.message : "Unknown database error",
      },
      { status: 500 }
    );
  }
}
