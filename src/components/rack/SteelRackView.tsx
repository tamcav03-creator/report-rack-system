"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  FolderOpen,
  Layers,
  Plus,
  Upload,
} from "lucide-react";
import type { DocumentItem } from "@/types";
import { ReportBook3D } from "./ReportBook3D";
import { DigitalPagination } from "./DigitalPagination";

interface SteelRackViewProps {
  documents: DocumentItem[];
  selectedYear: number | "all";
  isAdmin: boolean;
  onOpenDetail: (doc: DocumentItem) => void;
  onShareDocument: (doc: DocumentItem) => void;
  onOpenAddDocument: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  isImporting: boolean;
}

export function SteelRackView({
  documents,
  selectedYear,
  isAdmin,
  onOpenDetail,
  onShareDocument,
  onOpenAddDocument,
  onExportJson,
  onImportJson,
  isImporting,
}: SteelRackViewProps) {
  const [booksPerShelf, setBooksPerShelf] = useState(4);
  const [currentPage, setCurrentPage] = useState(1);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Responsive capacity per shelf: mobile=2, tablet=3, desktop=4
  useEffect(() => {
    const updateCapacity = () => {
      const w = window.innerWidth;
      if (w < 640) {
        setBooksPerShelf(2);
      } else if (w < 1024) {
        setBooksPerShelf(3);
      } else {
        setBooksPerShelf(4);
      }
    };
    updateCapacity();
    window.addEventListener("resize", updateCapacity);
    return () => window.removeEventListener("resize", updateCapacity);
  }, []);

  const itemsPerPage = booksPerShelf * 3;
  const totalPages = Math.max(1, Math.ceil(documents.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  // Reset to page 1 when filters/year change significantly
  const filterSignature = `${selectedYear}-${documents.length}`;
  const prevSigRef = useRef(filterSignature);
  useEffect(() => {
    if (prevSigRef.current !== filterSignature) {
      prevSigRef.current = filterSignature;
      setCurrentPage(1);
    }
  }, [filterSignature]);

  const pageDocs = useMemo(() => {
    const start = (safePage - 1) * itemsPerPage;
    return documents.slice(start, start + itemsPerPage);
  }, [documents, safePage, itemsPerPage]);

  // Split into 3 shelves always
  const shelves = useMemo(() => {
    return [0, 1, 2].map((shelfIdx) =>
      pageDocs.slice(shelfIdx * booksPerShelf, (shelfIdx + 1) * booksPerShelf)
    );
  }, [pageDocs, booksPerShelf]);

  const gridColsClass =
    booksPerShelf === 2
      ? "grid-cols-2"
      : booksPerShelf === 3
      ? "grid-cols-3"
      : "grid-cols-4";

  return (
    <div className="steel-rack-frame rounded-2xl overflow-hidden">
      {/* Brushed Steel Top Header Bar */}
      <div className="steel-header-bar px-4 sm:px-6 py-3.5 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Industrial nameplate with corner rivets */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="w-9 h-9 rounded-lg bg-slate-900/80 border border-slate-500/40 flex items-center justify-center shadow-inner">
            <Layers className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-heading font-semibold">
              MODERN STEEL SHELVING UNIT • 3-TIER
            </p>
            <h2 className="text-sm sm:text-base font-heading font-bold text-slate-100 leading-tight">
              ชั้นวางเอกสารและรายงานประจำปี
            </h2>
          </div>
        </div>

        {/* Center: Glowing LED Fiscal Year Readout */}
        <div className="led-display-panel px-4 sm:px-5 py-1.5 rounded-lg flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8] animate-pulse" />
          <span className="text-[11px] font-heading text-slate-400">ปีงบประมาณ</span>
          <span className="led-glow-text font-heading font-bold text-sm sm:text-base tracking-wide">
            {selectedYear === "all" ? "ทั้งหมดทุกปี พ.ศ." : `พ.ศ. ${selectedYear}`}
          </span>
        </div>

        {/* Right: Export / Import JSON buttons (Admin only) */}
        {isAdmin ? (
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              type="button"
              onClick={onExportJson}
              title="ส่งออกข้อมูลสำรองเป็นไฟล์ JSON"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-600/80 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              disabled={isImporting}
              onClick={() => importInputRef.current?.click()}
              title="นำเข้าข้อมูลสำรองจากไฟล์ JSON"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-600/80 transition disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isImporting ? "กำลังนำเข้า..." : "Import JSON"}</span>
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = "";
                }
              }}
            />
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2 text-[11px] font-heading text-slate-300 bg-slate-900/50 border border-slate-600/50 px-3 py-1.5 rounded-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>เปิดดูและดาวน์โหลดเอกสารได้ทันที</span>
          </div>
        )}
      </div>

      {/* Main Rack Interior: Left Steel Upright | Perforated Back + 3 Shelves | Right Steel Upright */}
      <div className="flex items-stretch">
        {/* Left Slotted Steel Upright */}
        <div
          className="steel-upright w-4 sm:w-6 shrink-0 flex justify-center py-2"
          aria-hidden="true"
        >
          <div className="steel-upright-slots w-1.5 sm:w-2 h-full opacity-90" />
        </div>

        {/* Center Perforated Steel Cabinet with 3 Shelves */}
        <div className="flex-1 min-w-0 perforated-backpanel flex flex-col">
          {documents.length === 0 ? (
            /* Empty Rack State inside the 3-tier steel cabinet */
            <div className="relative flex flex-col">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="relative">
                  <div className="shelf-led-strip w-full" />
                  <div className="shelf-led-wash px-4 sm:px-8 pt-6 pb-4 min-h-[160px] sm:min-h-[195px] flex items-center justify-center">
                    {idx === 1 && (
                      <div className="bg-slate-900/85 border border-slate-700/80 backdrop-blur-sm rounded-2xl px-6 py-5 text-center max-w-md shadow-xl">
                        <FolderOpen className="w-9 h-9 text-sky-400 mx-auto mb-2.5" />
                        <p className="text-sm sm:text-base font-heading font-semibold text-white">
                          ไม่พบเอกสารบนชั้นวางตามเงื่อนไขที่เลือก
                        </p>
                        <p className="text-xs sm:text-sm font-body text-slate-300 mt-1">
                          {isAdmin
                            ? "ลองเปลี่ยนปีงบประมาณ ล้างตัวกรอง หรือเพิ่มรายงานฉบับใหม่เข้าสู่ชั้นวาง"
                            : "ลองเปลี่ยนปีงบประมาณ หรือล้างคำค้นหาและตัวกรองเพื่อดูเอกสารอื่น"}
                        </p>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={onOpenAddDocument}
                            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-heading font-bold text-xs sm:text-sm transition cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            เพิ่มรายงานฉบับใหม่
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="steel-shelf-surface h-2.5 w-full" />
                  <div className="steel-shelf-lip h-4 w-full" />
                </div>
              ))}
            </div>
          ) : (
            shelves.map((shelfDocs, shelfIndex) => (
              <div key={shelfIndex} className="relative flex flex-col">
                {/* Hidden LED Strip Light under top overhang */}
                <div className="shelf-led-strip w-full" aria-hidden="true" />

                {/* Shelf Compartment with LED Downlight Wash */}
                <div className="shelf-led-wash relative px-3 sm:px-6 lg:px-8 pt-6 sm:pt-7 pb-1 min-h-[240px] sm:min-h-[268px] flex flex-col justify-end">
                  {/* Subtle shelf index tag on top-left inside cabinet */}
                  <span className="absolute top-2.5 left-3.5 text-[10px] font-mono tracking-widest text-slate-400/70 select-none">
                    SHELF 0{shelfIndex + 1}
                  </span>

                  <div
                    className={`grid ${gridColsClass} gap-x-4 sm:gap-x-6 lg:gap-x-8 items-end w-full`}
                  >
                    {shelfDocs.map((doc) => (
                      <ReportBook3D
                        key={doc.id}
                        document={doc}
                        onOpenDetail={onOpenDetail}
                        onShare={onShareDocument}
                      />
                    ))}
                  </div>
                </div>

                {/* Folded 3D Steel Shelf Surface & Front Lip */}
                <div className="steel-shelf-surface h-2.5 w-full" aria-hidden="true" />
                <div className="steel-shelf-lip h-4 w-full flex items-center justify-between px-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500/60" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500/60" />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Slotted Steel Upright */}
        <div
          className="steel-upright w-4 sm:w-6 shrink-0 flex justify-center py-2"
          aria-hidden="true"
        >
          <div className="steel-upright-slots w-1.5 sm:w-2 h-full opacity-90" />
        </div>
      </div>

      {/* Digital Footer Pagination */}
      <DigitalPagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={documents.length}
        itemsPerPage={itemsPerPage}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
