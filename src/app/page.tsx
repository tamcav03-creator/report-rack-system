import React from "react";
import { getCategories, getDocuments, getFiscalYears } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import type { ActiveView } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; year?: string }>;
}) {
  const params = await searchParams;
  const [years, categories, documents] = await Promise.all([
    getFiscalYears(),
    getCategories(),
    getDocuments(),
  ]);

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
    />
  );
}
