import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  BackupPayload,
  CategoryItem,
  DocumentFormPayload,
  DocumentItem,
  DocumentStatus,
  FiscalYearItem,
} from "@/types";

function normalizeSupabaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

function getSupabaseConfig() {
  const rawUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "";

  const rawKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    "";

  const url = normalizeSupabaseUrl(rawUrl);
  const key = rawKey.trim();

  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseConfig();
  return Boolean(url && key);
}

export function getSupabaseDiagnostics() {
  const { url, key } = getSupabaseConfig();
  let keyType: "publishable" | "secret" | "legacy_jwt" | "custom" | "none" =
    "none";
  if (key.startsWith("sb_publishable_")) keyType = "publishable";
  else if (key.startsWith("sb_secret_")) keyType = "secret";
  else if (key.split(".").length === 3) keyType = "legacy_jwt";
  else if (key.length > 0) keyType = "custom";

  let host = "";
  try {
    host = url ? new URL(url).host : "";
  } catch {
    host = "invalid-url";
  }

  return {
    configured: Boolean(url && key),
    hasUrl: Boolean(url),
    hasKey: Boolean(key),
    host,
    keyType,
  };
}

function getClient(): SupabaseClient {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    throw new Error("ยังไม่ได้ตั้งค่า NEXT_PUBLIC_SUPABASE_URL หรือ SUPABASE_ANON_KEY");
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function uploadToSupabaseStorage(
  bucket: "report-files" | "report-covers",
  storedName: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const supabase = getClient();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(storedName, buffer, {
      contentType: contentType || "application/octet-stream",
      upsert: true,
    });

  if (error) {
    throw new Error(`อัปโหลดไฟล์ไปยัง Supabase Storage ไม่สำเร็จ: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(storedName);
  return data.publicUrl;
}

// ---------------- Fiscal Years ----------------

export async function sbGetFiscalYears(): Promise<FiscalYearItem[]> {
  const supabase = getClient();
  const [yearsRes, docsRes] = await Promise.all([
    supabase
      .from("fiscal_years")
      .select("year, created_at")
      .order("year", { ascending: false }),
    supabase.from("documents").select("fiscal_year"),
  ]);

  if (yearsRes.error) {
    throw new Error(`ดึงข้อมูลปีงบประมาณไม่สำเร็จ: ${yearsRes.error.message}`);
  }
  if (docsRes.error) {
    throw new Error(`ดึงจำนวนเอกสารรายปีไม่สำเร็จ: ${docsRes.error.message}`);
  }

  const counts = new Map<number, number>();
  for (const d of docsRes.data ?? []) {
    const yr = Number(d.fiscal_year);
    counts.set(yr, (counts.get(yr) ?? 0) + 1);
  }

  return (yearsRes.data ?? []).map((y) => ({
    year: Number(y.year),
    created_at: String(y.created_at),
    document_count: counts.get(Number(y.year)) ?? 0,
  }));
}

export async function sbCreateFiscalYear(year: number): Promise<FiscalYearItem> {
  if (!Number.isInteger(year) || year < 2400 || year > 2999) {
    throw new Error("กรุณาระบุปีงบประมาณ พ.ศ. เป็นตัวเลข 4 หลักที่ถูกต้อง (เช่น 2571)");
  }

  const supabase = getClient();
  const { data: existing, error: checkErr } = await supabase
    .from("fiscal_years")
    .select("year")
    .eq("year", year)
    .maybeSingle();

  if (checkErr) throw new Error(checkErr.message);
  if (existing) {
    throw new Error(`ปีงบประมาณ พ.ศ. ${year} มีอยู่ในระบบแล้ว`);
  }

  const { data, error } = await supabase
    .from("fiscal_years")
    .insert({ year })
    .select("year, created_at")
    .single();

  if (error) throw new Error(error.message);

  return {
    year: Number(data.year),
    created_at: String(data.created_at),
    document_count: 0,
  };
}

export async function sbDeleteFiscalYear(year: number): Promise<void> {
  const supabase = getClient();
  const [yearsRes, docsRes] = await Promise.all([
    supabase.from("fiscal_years").select("year"),
    supabase.from("documents").select("id").eq("fiscal_year", year),
  ]);

  if (yearsRes.error) throw new Error(yearsRes.error.message);
  if (docsRes.error) throw new Error(docsRes.error.message);

  const allYears = yearsRes.data ?? [];
  const docsInYear = docsRes.data ?? [];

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

  const { error } = await supabase
    .from("fiscal_years")
    .delete()
    .eq("year", year);
  if (error) throw new Error(error.message);
}

// ---------------- Categories ----------------

export async function sbGetCategories(): Promise<CategoryItem[]> {
  const supabase = getClient();
  const [catsRes, docsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.from("documents").select("category_id"),
  ]);

  if (catsRes.error) {
    throw new Error(`ดึงข้อมูลหมวดหมู่ไม่สำเร็จ: ${catsRes.error.message}`);
  }
  if (docsRes.error) {
    throw new Error(`ดึงจำนวนเอกสารรายหมวดหมู่ไม่สำเร็จ: ${docsRes.error.message}`);
  }

  const counts = new Map<string, number>();
  for (const d of docsRes.data ?? []) {
    const cid = String(d.category_id);
    counts.set(cid, (counts.get(cid) ?? 0) + 1);
  }

  return (catsRes.data ?? []).map((c) => ({
    id: String(c.id),
    name: String(c.name),
    color: String(c.color),
    sort_order: Number(c.sort_order ?? 0),
    created_at: String(c.created_at),
    updated_at: String(c.updated_at),
    document_count: counts.get(String(c.id)) ?? 0,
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

  const supabase = getClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ id, name: trimmedName, color, sort_order: nextOrder })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  return {
    id: String(data.id),
    name: String(data.name),
    color: String(data.color),
    sort_order: Number(data.sort_order ?? 0),
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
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

  const supabase = getClient();
  const { data, error } = await supabase
    .from("categories")
    .update({
      name: nextName,
      color: nextColor,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  return {
    id: String(data.id),
    name: String(data.name),
    color: String(data.color),
    sort_order: Number(data.sort_order ?? 0),
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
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

  const supabase = getClient();

  if (target.document_count > 0) {
    if (!reassignToCategoryId || reassignToCategoryId === id) {
      throw new Error(
        `หมวดหมู่นี้มีเอกสารใช้งานอยู่ ${target.document_count} รายการ กรุณาเลือกหมวดหมู่ปลายทางเพื่อย้ายเอกสารก่อนลบ`
      );
    }
    if (!all.some((c) => c.id === reassignToCategoryId)) {
      throw new Error("ไม่พบหมวดหมู่ปลายทางที่เลือก");
    }

    const { error: moveErr } = await supabase
      .from("documents")
      .update({
        category_id: reassignToCategoryId,
        updated_at: new Date().toISOString(),
      })
      .eq("category_id", id);

    if (moveErr) throw new Error(moveErr.message);
  }

  const { error: delErr } = await supabase
    .from("categories")
    .delete()
    .eq("id", id);
  if (delErr) throw new Error(delErr.message);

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
  categories?: { name: string; color: string } | Array<{ name: string; color: string }> | null;
}

function mapSupabaseDoc(row: RawSupabaseDocument): DocumentItem {
  const catRel = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;

  return {
    id: row.id,
    title: row.title,
    fiscal_year: Number(row.fiscal_year),
    category_id: row.category_id,
    category_name: catRel?.name ?? "ไม่ระบุหมวดหมู่",
    category_color: catRel?.color ?? "#0284c7",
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
  const supabase = getClient();
  let query = supabase
    .from("documents")
    .select("*, categories(name, color)")
    .order("fiscal_year", { ascending: false })
    .order("report_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters?.year && filters.year !== "all") {
    query = query.eq("fiscal_year", filters.year);
  }
  if (filters?.categoryId && filters.categoryId !== "all") {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`ดึงข้อมูลเอกสารไม่สำเร็จ: ${error.message}`);
  }

  let mapped = ((data ?? []) as unknown as RawSupabaseDocument[]).map(
    mapSupabaseDoc
  );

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
  const supabase = getClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*, categories(name, color)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapSupabaseDoc(data as unknown as RawSupabaseDocument) : null;
}

export async function sbCreateDocument(
  payload: DocumentFormPayload
): Promise<DocumentItem> {
  const title = payload.title?.trim();
  if (!title) throw new Error("กรุณาระบุชื่อเรื่องเอกสาร");

  const id = `doc-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  const supabase = getClient();

  const { error } = await supabase.from("documents").insert({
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
  });

  if (error) throw new Error(error.message);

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

  const supabase = getClient();
  const { error } = await supabase
    .from("documents")
    .update({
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
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  const updated = await sbGetDocumentById(id);
  if (!updated) throw new Error("ไม่พบเอกสารที่ต้องการแก้ไข");
  return updated;
}

export async function sbDeleteDocument(id: string): Promise<void> {
  const supabase = getClient();
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ---------------- Backup Export / Import ----------------

export async function sbExportBackupData(): Promise<BackupPayload> {
  const supabase = getClient();
  const [yearsRes, catsRes, docsRes] = await Promise.all([
    supabase
      .from("fiscal_years")
      .select("year, created_at")
      .order("year", { ascending: false }),
    supabase
      .from("categories")
      .select("id, name, color, sort_order, created_at, updated_at")
      .order("sort_order", { ascending: true }),
    supabase
      .from("documents")
      .select("*")
      .order("fiscal_year", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (yearsRes.error) throw new Error(yearsRes.error.message);
  if (catsRes.error) throw new Error(catsRes.error.message);
  if (docsRes.error) throw new Error(docsRes.error.message);

  return {
    version: "1.0.0",
    exported_at: new Date().toISOString(),
    fiscal_years: (yearsRes.data ?? []).map((y) => ({
      year: Number(y.year),
      created_at: String(y.created_at),
    })),
    categories: (catsRes.data ?? []) as BackupPayload["categories"],
    documents: (docsRes.data ?? []) as BackupPayload["documents"],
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

  const supabase = getClient();
  const now = new Date().toISOString();

  const yearsPayload = payload.fiscal_years
    .map((y) => ({ year: Number(y.year), created_at: y.created_at || now }))
    .filter((y) => Number.isInteger(y.year) && y.year >= 2400 && y.year <= 2999);

  if (yearsPayload.length > 0) {
    const { error } = await supabase
      .from("fiscal_years")
      .upsert(yearsPayload, { onConflict: "year" });
    if (error) throw new Error(error.message);
  }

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
    const { error } = await supabase
      .from("categories")
      .upsert(catsPayload, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }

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
    const { error } = await supabase
      .from("documents")
      .upsert(docsPayload, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }

  return {
    yearsCount: yearsPayload.length,
    categoriesCount: catsPayload.length,
    documentsCount: docsPayload.length,
  };
}
