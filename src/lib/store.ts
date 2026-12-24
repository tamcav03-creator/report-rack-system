import type {
  BackupPayload,
  CategoryItem,
  DocumentFormPayload,
  DocumentItem,
  FiscalYearItem,
} from "@/types";
import * as supabaseDb from "./supabase";

export function getActiveStorageMode(): "supabase" | "sqlite" {
  return supabaseDb.isSupabaseConfigured() ? "supabase" : "sqlite";
}

async function loadSqlite() {
  return import("./db");
}

export async function getFiscalYears(): Promise<FiscalYearItem[]> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbGetFiscalYears();
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.getFiscalYears();
}

export async function createFiscalYear(year: number): Promise<FiscalYearItem> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbCreateFiscalYear(year);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.createFiscalYear(year);
}

export async function deleteFiscalYear(year: number): Promise<void> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbDeleteFiscalYear(year);
  }
  const sqliteDb = await loadSqlite();
  sqliteDb.deleteFiscalYear(year);
}

export async function getCategories(): Promise<CategoryItem[]> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbGetCategories();
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.getCategories();
}

export async function createCategory(
  name: string,
  color: string
): Promise<CategoryItem> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbCreateCategory(name, color);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.createCategory(name, color);
}

export async function updateCategory(
  id: string,
  updates: { name?: string; color?: string }
): Promise<CategoryItem> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbUpdateCategory(id, updates);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.updateCategory(id, updates);
}

export async function deleteCategoryWithReassign(
  id: string,
  reassignToCategoryId?: string
): Promise<{ movedCount: number }> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbDeleteCategoryWithReassign(id, reassignToCategoryId);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.deleteCategoryWithReassign(id, reassignToCategoryId);
}

export async function getDocuments(filters?: {
  year?: number | "all";
  categoryId?: string;
  status?: string;
  search?: string;
}): Promise<DocumentItem[]> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbGetDocuments(filters);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.getDocuments(filters);
}

export async function getDocumentById(id: string): Promise<DocumentItem | null> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbGetDocumentById(id);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.getDocumentById(id);
}

export async function createDocument(
  payload: DocumentFormPayload
): Promise<DocumentItem> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbCreateDocument(payload);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.createDocument(payload);
}

export async function updateDocument(
  id: string,
  payload: DocumentFormPayload
): Promise<DocumentItem> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbUpdateDocument(id, payload);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.updateDocument(id, payload);
}

export async function deleteDocument(id: string): Promise<void> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbDeleteDocument(id);
  }
  const sqliteDb = await loadSqlite();
  sqliteDb.deleteDocument(id);
}

export async function exportBackupData(): Promise<BackupPayload> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbExportBackupData();
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.exportBackupData();
}

export async function importBackupData(payload: BackupPayload): Promise<{
  yearsCount: number;
  categoriesCount: number;
  documentsCount: number;
}> {
  if (supabaseDb.isSupabaseConfigured()) {
    return supabaseDb.sbImportBackupData(payload);
  }
  const sqliteDb = await loadSqlite();
  return sqliteDb.importBackupData(payload);
}
