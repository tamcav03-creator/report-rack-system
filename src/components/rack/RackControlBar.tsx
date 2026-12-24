"use client";

import React from "react";
import {
  CalendarPlus,
  Filter,
  Plus,
  Search,
  Tags,
  X,
} from "lucide-react";
import type { CategoryItem, FiscalYearItem } from "@/types";

interface RackControlBarProps {
  years: FiscalYearItem[];
  categories: CategoryItem[];
  selectedYear: number | "all";
  selectedCategoryId: string;
  selectedStatus: string;
  searchQuery: string;
  isAdmin: boolean;
  onYearChange: (year: number | "all") => void;
  onCategoryChange: (catId: string) => void;
  onStatusChange: (status: string) => void;
  onSearchChange: (q: string) => void;
  onOpenAddDocument: () => void;
  onOpenYearManager: () => void;
  onOpenCategoryManager: () => void;
}

export function RackControlBar({
  years,
  categories,
  selectedYear,
  selectedCategoryId,
  selectedStatus,
  searchQuery,
  isAdmin,
  onYearChange,
  onCategoryChange,
  onStatusChange,
  onSearchChange,
  onOpenAddDocument,
  onOpenYearManager,
  onOpenCategoryManager,
}: RackControlBarProps) {
  const hasActiveFilters =
    selectedCategoryId !== "all" ||
    selectedStatus !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <section className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl shadow-sm p-4 sm:p-5 space-y-4">
      {/* Row 1: Fiscal Year Dropdown + Admin Management Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Fiscal Year Selector */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-sky-500/40 focus-within:border-sky-500">
            <label
              htmlFor="fiscal-year-select"
              className="text-xs font-heading font-semibold text-slate-600 whitespace-nowrap"
            >
              ปีงบประมาณ:
            </label>
            <select
              id="fiscal-year-select"
              value={selectedYear === "all" ? "all" : String(selectedYear)}
              onChange={(e) => {
                const v = e.target.value;
                onYearChange(v === "all" ? "all" : Number(v));
              }}
              className="bg-transparent text-sm font-heading font-bold text-slate-900 focus:outline-none cursor-pointer pr-1"
            >
              <option value="all">ทั้งหมด ({years.reduce((s, y) => s + y.document_count, 0)} เล่ม)</option>
              {years.map((fy) => (
                <option key={fy.year} value={String(fy.year)}>
                  พ.ศ. {fy.year} ({fy.document_count} เล่ม)
                </option>
              ))}
            </select>
          </div>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={onOpenYearManager}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-heading font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4 text-sky-700" />
                <span>+ เพิ่มปี พ.ศ.</span>
              </button>

              <button
                type="button"
                onClick={onOpenCategoryManager}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-heading font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
              >
                <Tags className="w-4 h-4 text-emerald-700" />
                <span>จัดการหมวดหมู่</span>
              </button>
            </>
          )}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAddDocument}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-heading font-semibold text-white bg-slate-900 hover:bg-sky-700 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มเอกสาร / รายงานใหม่</span>
          </button>
        )}
      </div>

      {/* Row 2: Search + Category Filter + Status Filter */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1 border-t border-slate-100">
        {/* Search */}
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ค้นหาชื่อรายงาน, หน่วยงาน, รายละเอียด..."
            className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-body text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/35 focus:border-sky-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="ล้างคำค้นหา"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter */}
        <div className="md:col-span-4 flex items-center gap-2 bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 focus-within:bg-white focus-within:ring-2 focus-within:ring-sky-500/35 focus-within:border-sky-500">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            aria-label="กรองตามหมวดหมู่"
            value={selectedCategoryId}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full bg-transparent text-sm font-heading text-slate-800 focus:outline-none cursor-pointer"
          >
            <option value="all">ทุกหมวดหมู่ ({categories.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.document_count})
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter + Clear */}
        <div className="md:col-span-3 flex items-center gap-2">
          <select
            aria-label="กรองตามสถานะ"
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-sm font-heading text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/35 focus:border-sky-500 cursor-pointer"
          >
            <option value="all">ทุกสถานะ</option>
            <option value="completed">เสร็จสมบูรณ์</option>
            <option value="in_progress">กำลังดำเนินการ</option>
            <option value="draft">ฉบับร่าง</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onCategoryChange("all");
                onStatusChange("all");
                onSearchChange("");
              }}
              title="ล้างตัวกรองทั้งหมด"
              className="shrink-0 px-2.5 py-2 rounded-xl text-xs font-heading font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
            >
              ล้าง
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
