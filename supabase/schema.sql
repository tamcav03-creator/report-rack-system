-- ============================================================================
-- Report Rack & Dashboard System - Supabase (PostgreSQL + Storage) Schema
-- คัดลอกทั้งหมดไปวางใน Supabase -> SQL Editor -> New query แล้วกด Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. ตารางปีงบประมาณ
create table if not exists public.fiscal_years (
  year integer primary key check (year between 2400 and 2999),
  created_at timestamptz not null default now()
);

-- 2. ตารางหมวดหมู่
create table if not exists public.categories (
  id text primary key default ('cat-' || substr(gen_random_uuid()::text, 1, 8)),
  name text not null unique,
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. ตารางเอกสารและรายงาน
create table if not exists public.documents (
  id text primary key default ('doc-' || substr(gen_random_uuid()::text, 1, 12)),
  title text not null,
  fiscal_year integer not null references public.fiscal_years(year) on delete restrict,
  category_id text not null references public.categories(id) on delete restrict,
  status text not null default 'completed' check (status in ('completed', 'in_progress', 'draft')),
  department text not null default '',
  report_date text not null default '',
  description text not null default '',
  file_url text not null default '',
  file_name text not null default '',
  file_type text not null default '',
  file_size bigint not null default 0,
  external_url text not null default '',
  cover_type text not null default 'preset' check (cover_type in ('preset', 'custom')),
  cover_preset text not null default 'steel-navy',
  cover_image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_documents_year on public.documents(fiscal_year);
create index if not exists idx_documents_category on public.documents(category_id);
create index if not exists idx_documents_status on public.documents(status);

-- 4. มอบสิทธิ์ระดับตาราง (Table Grants) และเปิดใช้งาน RLS สำหรับใช้งานผ่าน API
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.fiscal_years to anon, authenticated;
grant select, insert, update, delete on table public.categories to anon, authenticated;
grant select, insert, update, delete on table public.documents to anon, authenticated;

alter table public.fiscal_years enable row level security;
alter table public.categories enable row level security;
alter table public.documents enable row level security;

drop policy if exists "Allow full access to fiscal_years" on public.fiscal_years;
create policy "Allow full access to fiscal_years"
  on public.fiscal_years for all to anon, authenticated
  using (true) with check (true);

drop policy if exists "Allow full access to categories" on public.categories;
create policy "Allow full access to categories"
  on public.categories for all to anon, authenticated
  using (true) with check (true);

drop policy if exists "Allow full access to documents" on public.documents;
create policy "Allow full access to documents"
  on public.documents for all to anon, authenticated
  using (true) with check (true);

-- 5. ข้อมูลตั้งต้น: ปีงบประมาณ 2568, 2569, 2570
insert into public.fiscal_years (year) values (2568), (2569), (2570)
on conflict (year) do nothing;

-- 6. ข้อมูลตั้งต้น: หมวดหมู่เริ่มต้น 5 หมวดหมู่
insert into public.categories (id, name, color, sort_order) values
  ('cat-annual', 'รายงานประจำปี', '#0284c7', 1),
  ('cat-budget', 'งบประมาณและการเงิน', '#059669', 2),
  ('cat-strategy', 'แผนยุทธศาสตร์และนโยบาย', '#d97706', 3),
  ('cat-kpi', 'ผลการดำเนินงานและ KPI', '#e11d48', 4),
  ('cat-research', 'งานวิจัยและมาตรฐานวิชาการ', '#0d9488', 5)
on conflict (id) do nothing;

-- 7. สร้าง Storage Buckets สำหรับไฟล์เอกสารและรูปหน้าปก
insert into storage.buckets (id, name, public)
values
  ('report-files', 'report-files', true),
  ('report-covers', 'report-covers', true)
on conflict (id) do nothing;

drop policy if exists "Public read report buckets" on storage.objects;
create policy "Public read report buckets"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('report-files', 'report-covers'));

drop policy if exists "Allow upload to report buckets" on storage.objects;
create policy "Allow upload to report buckets"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id in ('report-files', 'report-covers'));

drop policy if exists "Allow update in report buckets" on storage.objects;
create policy "Allow update in report buckets"
  on storage.objects for update to anon, authenticated
  using (bucket_id in ('report-files', 'report-covers'))
  with check (bucket_id in ('report-files', 'report-covers'));

drop policy if exists "Allow delete in report buckets" on storage.objects;
create policy "Allow delete in report buckets"
  on storage.objects for delete to anon, authenticated
  using (bucket_id in ('report-files', 'report-covers'));
