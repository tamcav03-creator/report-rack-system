"use client";

import React from "react";
import { Share2 } from "lucide-react";
import type { DocumentItem } from "@/types";
import { STATUS_CONFIG } from "@/lib/cover-themes";
import { BookCoverArtwork } from "./BookCoverArtwork";

interface ReportBook3DProps {
  document: DocumentItem;
  onOpenDetail: (doc: DocumentItem) => void;
  onShare: (doc: DocumentItem) => void;
}

export function ReportBook3D({
  document: doc,
  onOpenDetail,
  onShare,
}: ReportBook3DProps) {
  const statusInfo = STATUS_CONFIG[doc.status] ?? STATUS_CONFIG.completed;
  const isCustomCover = doc.cover_type === "custom" && Boolean(doc.cover_image_url);

  return (
    <div className="group relative flex flex-col items-center justify-end px-1 sm:px-2">
      {/* 3D Book Container */}
      <div className="book-3d-shell w-full max-w-[162px] sm:max-w-[172px] aspect-[3/4] cursor-pointer">
        {/* Main clickable cover button */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenDetail(doc)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenDetail(doc);
            }
          }}
          aria-label={`เปิดดูรายละเอียด ${doc.title}`}
          title={doc.title}
          className="book-3d-cover w-full h-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 focus:ring-offset-slate-900"
        >
          <BookCoverArtwork
            title={doc.title}
            fiscalYear={doc.fiscal_year}
            categoryName={doc.category_name}
            categoryColor={doc.category_color}
            department={doc.department}
            coverType={doc.cover_type}
            coverPreset={doc.cover_preset}
            coverImageUrl={doc.cover_image_url}
            fileType={doc.file_type}
            hasExternalUrl={Boolean(doc.external_url)}
            size="rack"
          />

          {/* Status indicator: unobtrusive corner dot on custom covers, full pill on preset covers */}
          {isCustomCover ? (
            <span
              title={`สถานะ: ${statusInfo.label}`}
              aria-label={`สถานะ: ${statusInfo.label}`}
              className="absolute left-2.5 bottom-2 z-30 w-2.5 h-2.5 rounded-full ring-2 ring-slate-950/75 shadow-sm"
              style={{ backgroundColor: statusInfo.dot }}
            />
          ) : (
            <span
              className="absolute left-2.5 top-9 z-30 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-heading font-semibold shadow-sm backdrop-blur-xs"
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.72)",
                color: "#f8fafc",
                border: "1px solid rgba(255, 255, 255, 0.16)",
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: statusInfo.dot }}
              />
              {statusInfo.label}
            </span>
          )}
        </div>

        {/* Quick Share Button (top-right of cover) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onShare(doc);
          }}
          title="แชร์รายงานนี้"
          aria-label={`แชร์รายงาน ${doc.title}`}
          className="absolute top-2 right-2 z-30 w-7 h-7 rounded-full bg-slate-900/70 hover:bg-sky-500 text-white border border-white/25 flex items-center justify-center shadow-md transition-all duration-150 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>

        {/* White Stacked Paper Edge on Right */}
        <div className="book-pages-edge" aria-hidden="true" />
        <div className="book-back-board" aria-hidden="true" />
      </div>

      {/* Contact shadow resting on steel shelf */}
      <div className="book-shelf-shadow max-w-[174px]" aria-hidden="true" />
    </div>
  );
}
