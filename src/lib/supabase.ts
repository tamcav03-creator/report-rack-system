import crypto from "node:crypto";
import type {
  BackupPayload,
  CategoryItem,
  DocumentFormPayload,
  DocumentItem,
  DocumentStatus,
  FiscalYearItem,
} from "@/types";

function getSupabaseConfig() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).replace(/\/+$/, "");

  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    "";

  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseConfig();
  return Boolean(url && key);
}

async function supabaseRest<T>(
  endpoint: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    prefer?: string;
  } = {}
): Promise<T> {
  const { url, key } = getSupabaseConfig();
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.prefer) {
    headers["Prefer"] = options.prefer;
  }

  const res = await fetch(`${url}/rest/v1/${endpoint}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    let errText = `Supabase API error (${res.status})`;
    try {
      const errJson = (await res.json()) as { message?: string; details?: string; hint?: string };
      errText = errJson.message || errJson.details || errText;
    } catch {
      const txt = await res.text().catch(() => "");
      if (txt) errText = txt;
    }
    throw new Error(errText);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function uploadToSupabaseStorage(
  bucket: "report-files" | "report-covers",
  storedName: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const { url, key } = getSupabaseConfig();
  const res = await fetch(
    `${url}/storage/v1/object/${bucket}/${encodeURIComponent(storedName)}`,
    {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": contentType || "application/octet-stream",
        "x-upsert": "true",
      },
      body: new Uint8Array(buffer),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(
      `อัปโหลดไฟล์ไปยัง Supabase Storage ไม่สำเร็จ (${res.status}): ${txt}`
    );
  }

  return `${url}/storage/v1/object/public/${bucket}/${encodeURIComponent(storedName)}`;
}

// ---------------- Fiscal Years ----------------

export async function sbGetFiscalYears(): Promise<FiscalYearItem[]> {
  const [years, docs] = await Promise.all([
    supabaseRest<Array<{ year: number; created_at: string }>>(
      "fiscal_years?select=year,created_at&order=year.desc"
    ),
    supabaseRest<Array<{ fiscal_year: number }>>(
      "documents?select=fiscal_year"
    ),
  ]);

  const counts = new Map<number, number>();
  for (const d of docs) {
    counts.set(d.fiscal_year, (counts.get(d.fiscal_year) ?? 0) + 1);
  }

  return years.map((y) => ({
    year: Number(y.year),
    created_at: y.created_at,
    document_count: counts.get(Number(y.year)) ?? 0,
  }));
}

export async function sbCreateFiscalYear(year: number): Promise<FiscalYearItem> {
  if (!Number.isInteger(year) || year < 2400 || year > 2999) {
    throw new Error("กรุณาระบุปีงบประมาณ พ.ศ. เป็นตัวเลข 4 หลักที่ถูกต้อง (เช่น 2571)");
  }

  const existing = await supabaseRest<Array<{ year: number }>>(
    `fiscal_years?select=year&year=eq.${year}`
  );
  if (existing.length > 0) {
    throw new Error(`ปีงบประมาณ พ.ศ. ${year} มีอยู่ในระบบแล้ว`);
  }

  const rows = await supabaseRest<Array<{ year: number; created_at: string }>>(
    "fiscal_years",
    {
      method: "POST",
      body: { year },
      prefer: "return=representation",
    }
  );

  const created = rows[0];
  return {
    year: Number(created.year),
    created_at: created.created_at,
    document_count: 0,
  };
}

export async function sbDeleteFiscalYear(year: number): Promise<void> {
  const [allYears, docsInYear] = await Promise.all([
    supabaseRest<Array<{ year: number }>>("fiscal_years?select=year"),
    supabaseRest<Array<{ id: string }>>(
      `documents?select=id&fiscal_year=eq.${year}`
    ),
  ]);

  if (!allYears.some((y) => Number(y.year) === year)) {
    throw new Error(`ไม่พบปีงบประมาณ พ.ศ. ${year}`);
  }
  if (docsInYear.length > 0) {
    throw new Error(
      `ไม่สามารถลบปีงบประมาณ พ.ศ. ${year} ได้ เนื่องจากยังมีเอกสารผูกอยู่จำนวน ${docsInYear.length} รายการ กรุณาย้ายหรือลบเอกสารก่อน`
    );
  }
  if (allYears.length <= 1) {
    throw new Error("ไม่สามารถลบปีงบประมาณสุดท้ายของระบบได้");
  }

  await supabaseRest(`fiscal_years?year=eq.${year}`, { method: "DELETE" });
}

// ---------------- Categories ----------------

export async function sbGetCategories(): Promise<CategoryItem[]> {
  const [cats, docs] = await Promise.all([
    supabaseRest<
      Array<{
        id: string;
        name: string;
        color: string;
        sort_order: number;
        created_at: string;
        updated_at: string;
      }>
    >("categories?select=*&order=sort_order.asc,created_at.asc"),
    supabaseRest<Array<{ category_id: string }>>("documents?select=category_id"),
  ]);

  const counts = new Map<string, number>();
  for (const d of docs) {
    counts.set(d.category_id, (counts.get(d.category_id) ?? 0) + 1);
  }

  return cats.map((c) => ({
    ...c,
    sort_order: Number(c.sort_order ?? 0),
    document_count: counts.get(c.id) ?? 0,
  }));
}

export async function sbCreateCategory(
  name: string,
  color: string
): Promise<CategoryItem> {
  const trimmedName = name.trim();
  if (!trimmedName) throw new Error("กรุณาระบุชื่อหมวดหมู่");
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    throw new Error("รหัสสีหมวดหมู่ไม่ถูกต้อง (ต้องเป็นรูปแบบ #RRGGBB)");
  }

  const existing = await sbGetCategories();
  if (existing.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase())) {
    throw new Error(`หมวดหมู่ "${trimmedName}" มีอยู่ในระบบแล้ว`);
  }

  const nextOrder =
    existing.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;
  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;

  const rows = await supabaseRest<
    Array<{
      id: string;
      name: string;
      color: string;
      sort_order: number;
      created_at: string;
      updated_at: string;
    }>
  >("categories", {
    method: "POST",
    body: { id, name: trimmedName, color, sort_order: nextOrder },
    prefer: "return=representation",
  });

  return {
    ...rows[0],
    document_count: 0,
  };
}

export async function sbUpdateCategory(
  id: string,
  updates: { name?: string; color?: string }
): Promise<CategoryItem> {
  const all = await sbGetCategories();
  const current = all.find((c) => c.id === id);
  if (!current) throw new Error("ไม่พบหมวดหมู่ที่ต้องการแก้ไข");

  const nextName =
    updates.name !== undefined ? updates.name.trim() : current.name;
  const nextColor = updates.color !== undefined ? updates.color : current.color;

  if (!nextName) throw new Error("กรุณาระบุชื่อหมวดหมู่");
  if (!/^#[0-9a-fA-F]{6}$/.test(nextColor)) {
    throw new Error("รหัสสีหมวดหมู่ไม่ถูกต้อง");
  }
  if (
    all.some(
      (c) => c.id !== id && c.name.toLowerCase() === nextName.toLowerCase()
    )
  ) {
    throw new Error(`หมวดหมู่ "${nextName}" มีอยู่ในระบบแล้ว`);
  }

  const now = new Date().toISOString();
  const rows = await supabaseRest<
    Array<{
      id: string;
      name: string;
      color: string;
      sort_order: number;
      created_at: string;
      updated_at: string;
    }>
  >(`categories?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { name: nextName, color: nextColor, updated_at: now },
    prefer: "return=representation",
  });

  return {
    ...rows[0],
    document_count: current.document_count,
  };
}

export async function sbDeleteCategoryWithReassign(
  id: string,
  reassignToCategoryId?: string
): Promise<{ movedCount: number }> {
  const all = await sbGetCategories();
  const target = all.find((c) => c.id === id);
  if (!target) throw new Error("ไม่พบหมวดหมู่ที่ต้องการลบ");
  if (all.length <= 1) {
    throw new Error("ไม่สามารถลบหมวดหมู่สุดท้ายของระบบได้");
  }

  if (target.document_count > 0) {
    if (!reassignToCategoryId || reassignToCategoryId === id) {
      throw new Error(
        `หมวดหมู่นี้มีเอกสารใช้งานอยู่ ${target.document_count} รายการ กรุณาเลือกหมวดหมู่ปลายทางเพื่อย้ายเอกสารก่อนลบ`
      );
    }
    if (!all.some((c) => c.id === reassignToCategoryId)) {
      throw new Error("ไม่พบหมวดหมู่ปลายทางที่เลือก");
    }

    await supabaseRest(`documents?category_id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        category_id: reassignToCategoryId,
        updated_at: new Date().toISOString(),
      },
    });
  }

  await supabaseRest(`categories?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  return { movedCount: target.document_count };
}

// ---------------- Documents ----------------

interface RawSupabaseDocument {
  id: string;
  title: string;
  fiscal_year: number;
  category_id: string;
  status: DocumentStatus;
  department: string;
  report_date: string;
  description: string;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size: number;
  external_url: string;
  cover_type: "preset" | "custom";
  cover_preset: string;
  cover_image_url: string;
  created_at: string;
  updated_at: string;
  categories?: { name: string; color: string } | null;
}

function mapSupabaseDoc(row: RawSupabaseDocument): DocumentItem {
  return {
    id: row.id,
    title: row.title,
    fiscal_year: Number(row.fiscal_year),
    category_id: row.category_id,
    category_name: row.categories?.name ?? "ไม่ระบุหมวดหมู่",
    category_color: row.categories?.color ?? "#0284c7",
    status: row.status,
    department: row.department ?? "",
    report_date: row.report_date ?? "",
    description: row.description ?? "",
    file_url: row.file_url ?? "",
    file_name: row.file_name ?? "",
    file_type: row.file_type ?? "",
    file_size: Number(row.file_size ?? 0),
    external_url: row.external_url ?? "",
    cover_type: row.cover_type === "custom" ? "custom" : "preset",
    cover_preset: row.cover_preset || "steel-navy",
    cover_image_url: row.cover_image_url ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function sbGetDocuments(filters?: {
  year?: number | "all";
  categoryId?: string;
  status?: string;
  search?: string;
}): Promise<DocumentItem[]> {
  const params = new URLSearchParams();
  params.set("select", "*,categories(name,color)");
  params.set("order", "fiscal_year.desc,report_date.desc,created_at.desc");

  if (filters?.year && filters.year !== "all") {
    params.set("fiscal_year", `eq.${filters.year}`);
  }
  if (filters?.categoryId && filters.categoryId !== "all") {
    params.set("category_id", `eq.${filters.categoryId}`);
  }
  if (filters?.status && filters.status !== "all") {
    params.set("status", `eq.${filters.status}`);
  }

  const rows = await supabaseRest<RawSupabaseDocument[]>(
    `documents?${params.toString()}`
  );
  let mapped = rows.map(mapSupabaseDoc);

  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    mapped = mapped.filter((d) =>
      `${d.title} ${d.department} ${d.description} ${d.category_name}`
        .toLowerCase()
        .includes(q)
    );
  }

  return mapped;
}

export async function sbGetDocumentById(
  id: string
): Promise<DocumentItem | null> {
  const rows = await supabaseRest<RawSupabaseDocument[]>(
    `documents?select=*,categories(name,color)&id=eq.${encodeURIComponent(id)}`
  );
  return rows[0] ? mapSupabaseDoc(rows[0]) : null;
}

export async function sbCreateDocument(
  payload: DocumentFormPayload
): Promise<DocumentItem> {
  const title = payload.title?.trim();
  if (!title) throw new Error("กรุณาระบุชื่อเรื่องเอกสาร");

  const id = `doc-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();

  await supabaseRest("documents", {
    method: "POST",
    body: {
      id,
      title,
      fiscal_year: Number(payload.fiscal_year),
      category_id: payload.category_id,
      status: payload.status || "completed",
      department: payload.department?.trim() || "",
      report_date: payload.report_date?.trim() || "",
      description: payload.description?.trim() || "",
      file_url: payload.file_url?.trim() || "",
      file_name: payload.file_name?.trim() || "",
      file_type: payload.file_type?.trim() || "",
      file_size: Number(payload.file_size || 0),
      external_url: payload.external_url?.trim() || "",
      cover_type: payload.cover_type === "custom" ? "custom" : "preset",
      cover_preset: payload.cover_preset || "steel-navy",
      cover_image_url: payload.cover_image_url?.trim() || "",
      created_at: now,
      updated_at: now,
    },
  });

  const created = await sbGetDocumentById(id);
  if (!created) throw new Error("สร้างเอกสารไม่สำเร็จ");
  return created;
}

export async function sbUpdateDocument(
  id: string,
  payload: DocumentFormPayload
): Promise<DocumentItem> {
  const title = payload.title?.trim();
  if (!title) throw new Error("กรุณาระบุชื่อเรื่องเอกสาร");

  await supabaseRest(`documents?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: {
      title,
      fiscal_year: Number(payload.fiscal_year),
      category_id: payload.category_id,
      status: payload.status || "completed",
      department: payload.department?.trim() || "",
      report_date: payload.report_date?.trim() || "",
      description: payload.description?.trim() || "",
      file_url: payload.file_url?.trim() || "",
      file_name: payload.file_name?.trim() || "",
      file_type: payload.file_type?.trim() || "",
      file_size: Number(payload.file_size || 0),
      external_url: payload.external_url?.trim() || "",
      cover_type: payload.cover_type === "custom" ? "custom" : "preset",
      cover_preset: payload.cover_preset || "steel-navy",
      cover_image_url: payload.cover_image_url?.trim() || "",
      updated_at: new Date().toISOString(),
    },
  });

  const updated = await sbGetDocumentById(id);
  if (!updated) throw new Error("ไม่พบเอกสารที่ต้องการแก้ไข");
  return updated;
}

export async function sbDeleteDocument(id: string): Promise<void> {
  await supabaseRest(`documents?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------------- Backup Export / Import ----------------

export async function sbExportBackupData(): Promise<BackupPayload> {
  const [fiscal_years, categories, documents] = await Promise.all([
    supabaseRest<BackupPayload["fiscal_years"]>(
      "fiscal_years?select=year,created_at&order=year.desc"
    ),
    supabaseRest<BackupPayload["categories"]>(
      "categories?select=id,name,color,sort_order,created_at,updated_at&order=sort_order.asc"
    ),
    supabaseRest<BackupPayload["documents"]>(
      "documents?select=*&order=fiscal_year.desc,created_at.desc"
    ),
  ]);

  return {
    version: "1.0.0",
    exported_at: new Date().toISOString(),
    fiscal_years,
    categories,
    documents,
  };
}

export async function sbImportBackupData(payload: BackupPayload): Promise<{
  yearsCount: number;
  categoriesCount: number;
  documentsCount: number;
}> {
  if (
    !payload ||
    !Array.isArray(payload.fiscal_years) ||
    !Array.isArray(payload.categories) ||
    !Array.isArray(payload.documents)
  ) {
    throw new Error("โครงสร้างไฟล์ JSON ไม่ถูกต้อง (ต้องมี fiscal_years, categories และ documents)");
  }

  const now = new Date().toISOString();

  // Upsert years
  const yearsPayload = payload.fiscal_years
    .map((y) => ({ year: Number(y.year), created_at: y.created_at || now }))
    .filter((y) => Number.isInteger(y.year) && y.year >= 2400 && y.year <= 2999);

  if (yearsPayload.length > 0) {
    await supabaseRest("fiscal_years?on_conflict=year", {
      method: "POST",
      body: yearsPayload,
      prefer: "resolution=merge-duplicates",
    });
  }

  // Upsert categories
  const catsPayload = payload.categories
    .filter((c) => c.id && c.name)
    .map((c, idx) => ({
      id: String(c.id),
      name: String(c.name),
      color: /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : "#0284c7",
      sort_order: Number(c.sort_order ?? idx + 1),
      created_at: c.created_at || now,
      updated_at: c.updated_at || now,
    }));

  if (catsPayload.length > 0) {
    await supabaseRest("categories?on_conflict=id", {
      method: "POST",
      body: catsPayload,
      prefer: "resolution=merge-duplicates",
    });
  }

  // Upsert documents
  const validYears = new Set(yearsPayload.map((y) => y.year));
  const validCats = new Set(catsPayload.map((c) => c.id));
  const docsPayload = payload.documents
    .filter(
      (d) =>
        validYears.has(Number(d.fiscal_year)) &&
        validCats.has(String(d.category_id))
    )
    .map((d) => ({
      id: String(d.id || `doc-${crypto.randomUUID().slice(0, 12)}`),
      title: String(d.title || "เอกสารไม่มีชื่อ"),
      fiscal_year: Number(d.fiscal_year),
      category_id: String(d.category_id),
      status:
        d.status === "completed" ||
        d.status === "in_progress" ||
        d.status === "draft"
          ? d.status
          : "completed",
      department: String(d.department || ""),
      report_date: String(d.report_date || ""),
      description: String(d.description || ""),
      file_url: String(d.file_url || ""),
      file_name: String(d.file_name || ""),
      file_type: String(d.file_type || ""),
      file_size: Number(d.file_size || 0),
      external_url: String(d.external_url || ""),
      cover_type: d.cover_type === "custom" ? "custom" : "preset",
      cover_preset: String(d.cover_preset || "steel-navy"),
      cover_image_url: String(d.cover_image_url || ""),
      created_at: d.created_at || now,
      updated_at: d.updated_at || now,
    }));

  if (docsPayload.length > 0) {
    await supabaseRest("documents?on_conflict=id", {
      method: "POST",
      body: docsPayload,
      prefer: "resolution=merge-duplicates",
    });
  }

  return {
    yearsCount: yearsPayload.length,
    categoriesCount: catsPayload.length,
    documentsCount: docsPayload.length,
  };
}
