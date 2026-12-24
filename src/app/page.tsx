import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { isAdminSession, isUsingDefaultAdminPassword } from "@/lib/auth";
import {
  getActiveStorageMode,
  getCategories,
  getDocuments,
  getFiscalYears,
} from "@/lib/store";
import { getSupabaseDiagnostics } from "@/lib/supabase";
import { AppShell } from "@/components/AppShell";
import type { ActiveView } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; year?: string }>;
}) {
  const params = await searchParams;
  const initialIsAdmin = await isAdminSession();
  const usingDefaultPassword = isUsingDefaultAdminPassword();

  let years;
  let categories;
  let documents;
  let loadError: string | null = null;

  try {
    [years, categories, documents] = await Promise.all([
      getFiscalYears(),
      getCategories(),
      getDocuments(),
    ]);
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "ไม่สามารถเชื่อมต่อฐานข้อมูลได้";
  }

  if (loadError || !years || !categories || !documents) {
    const mode = getActiveStorageMode();
    const diag = getSupabaseDiagnostics();

    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-[#eef2f6]">
        <div className="max-w-lg w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-4 flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <h1 className="font-heading font-bold text-base">
                ไม่สามารถเชื่อมต่อฐานข้อมูลได้ในขณะนี้
              </h1>
              <p className="text-xs text-slate-400 font-body">
                โหมดฐานข้อมูล: {mode === "supabase" ? "Supabase" : "Local SQLite"}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-4 font-body text-sm text-slate-700">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs break-words">
              <strong className="font-heading">รายละเอียดข้อผิดพลาด:</strong>{" "}
              {loadError}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-heading font-bold text-slate-800">
                สถานะการตั้งค่า Environment Variables:
              </p>
              <p>
                • NEXT_PUBLIC_SUPABASE_URL:{" "}
                <strong className={diag.hasUrl ? "text-emerald-700" : "text-rose-700"}>
                  {diag.hasUrl ? `ตั้งค่าแล้ว (${diag.host})` : "ยังไม่ได้ตั้งค่า"}
                </strong>
              </p>
              <p>
                • SUPABASE_ANON_KEY:{" "}
                <strong className={diag.hasKey ? "text-emerald-700" : "text-rose-700"}>
                  {diag.hasKey ? `ตั้งค่าแล้ว (${diag.keyType})` : "ยังไม่ได้ตั้งค่า"}
                </strong>
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              กรุณาตรวจสอบค่า <code>NEXT_PUBLIC_SUPABASE_URL</code> (ควรเป็น{" "}
              <code>https://&lt;project&gt;.supabase.co</code>) และ{" "}
              <code>SUPABASE_ANON_KEY</code> ในหน้า Settings → Environment
              Variables ของ Vercel จากนั้นกด Redeploy หรือรีโหลดหน้านี้
            </p>

            <a
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-sky-700 text-white font-heading font-semibold text-sm transition"
            >
              <RefreshCw className="w-4 h-4" />
              ลองโหลดหน้าใหม่อีกครั้ง
            </a>
          </div>
        </div>
      </main>
    );
  }

  const initialView: ActiveView =
    params.view === "dashboard" ? "dashboard" : "rack";

  let initialYear: number | "all" = "all";
  if (params.year && /^\d{4}$/.test(params.year)) {
    const parsedYear = Number(params.year);
    if (years.some((y) => y.year === parsedYear)) {
      initialYear = parsedYear;
    }
  }

  return (
    <AppShell
      initialYears={years}
      initialCategories={categories}
      initialDocuments={documents}
      initialView={initialView}
      initialYear={initialYear}
      initialIsAdmin={initialIsAdmin}
      usingDefaultPassword={usingDefaultPassword}
    />
  );
}
