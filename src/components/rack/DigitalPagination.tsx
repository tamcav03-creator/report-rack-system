"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DigitalPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export function DigitalPagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}: DigitalPaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(totalItems, currentPage * itemsPerPage);

  return (
    <div className="steel-header-bar border-t-2 border-t-slate-950 border-b-0 px-4 sm:px-6 py-3.5 rounded-b-xl flex flex-col sm:flex-row items-center justify-between gap-3">
      {/* Left readout */}
      <div className="flex items-center gap-2 text-xs text-slate-300 font-heading">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
        <span>
          แสดงรายการที่ <strong className="text-white">{startItem}</strong>–
          <strong className="text-white">{endItem}</strong> จากทั้งหมด{" "}
          <strong className="text-sky-300">{totalItems}</strong> เล่ม
        </span>
      </div>

      {/* Center Digital Pager: < ก่อนหน้า | 1 / X | ถัดไป > */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-heading font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600/80 shadow-inner transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          ก่อนหน้า
        </button>

        <div
          className="led-display-panel px-4 sm:px-5 py-1.5 rounded-lg min-w-[96px] text-center"
          aria-live="polite"
        >
          <span className="led-glow-text font-mono font-bold text-sm sm:text-base tracking-widest">
            {currentPage} / {safeTotalPages}
          </span>
        </div>

        <button
          type="button"
          disabled={currentPage >= safeTotalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-heading font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600/80 shadow-inner transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          ถัดไป
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Right capacity readout */}
      <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-400 font-heading">
        <span>ความจุตู้ 3 ชั้นวาง • {itemsPerPage} เล่ม/หน้า</span>
      </div>
    </div>
  );
}
