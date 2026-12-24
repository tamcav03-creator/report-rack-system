export type DocumentStatus = "completed" | "in_progress" | "draft";

export type CoverType = "preset" | "custom";

export interface FiscalYearItem {
  year: number;
  created_at: string;
  document_count: number;
}

export interface CategoryItem {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  document_count: number;
}

export interface DocumentItem {
  id: string;
  title: string;
  fiscal_year: number;
  category_id: string;
  category_name: string;
  category_color: string;
  status: DocumentStatus;
  department: string;
  report_date: string;
  description: string;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size: number;
  external_url: string;
  cover_type: CoverType;
  cover_preset: string;
  cover_image_url: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentFormPayload {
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
  cover_type: CoverType;
  cover_preset: string;
  cover_image_url: string;
}

export interface BackupPayload {
  version: string;
  exported_at: string;
  fiscal_years: Array<{ year: number; created_at: string }>;
  categories: Array<{
    id: string;
    name: string;
    color: string;
    sort_order: number;
    created_at: string;
    updated_at: string;
  }>;
  documents: Array<{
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
    cover_type: CoverType;
    cover_preset: string;
    cover_image_url: string;
    created_at: string;
    updated_at: string;
  }>;
}

export type ActiveView = "rack" | "dashboard";
