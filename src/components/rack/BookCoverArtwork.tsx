"use client";

import React from "react";
import { FileSpreadsheet, FileText, Globe, Paperclip } from "lucide-react";
import { getCoverTheme } from "@/lib/cover-themes";

interface BookCoverArtworkProps {
  title: string;
  fiscalYear: number;
  categoryName: string;
  categoryColor: string;
  department?: string;
  coverType: "preset" | "custom";
  coverPreset?: string;
  coverImageUrl?: string;
  fileType?: string;
  hasExternalUrl?: boolean;
  size?: "rack" | "large" | "preview";
}

function PatternOverlay({
  pattern,
  accent,
}: {
  pattern: string;
  accent: string;
}) {
  if (pattern === "grid") {
    return (
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.14] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="cover-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <path
              d="M 22 0 L 0 0 0 22"
              fill="none"
              stroke={accent}
              strokeWidth="0.9"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cover-grid)" />
      </svg>
    );
  }
  if (pattern === "diagonal") {
    return (
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.14] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="cover-diag"
            width="16"
            height="16"
            patternTransform="rotate(35)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="16" stroke={accent} strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cover-diag)" />
      </svg>
    );
  }
  if (pattern === "rings") {
    return (
      <svg
        className="absolute -right-8 -bottom-10 h-44 w-44 opacity-[0.18] pointer-events-none"
        viewBox="0 0 160 160"
        fill="none"
      >
        <circle cx="80" cy="80" r="24" stroke={accent} strokeWidth="1.5" />
        <circle cx="80" cy="80" r="44" stroke={accent} strokeWidth="1.5" />
        <circle cx="80" cy="80" r="64" stroke={accent} strokeWidth="1.5" />
      </svg>
    );
  }
  if (pattern === "bars") {
    return (
      <svg
        className="absolute right-2 bottom-2 h-24 w-24 opacity-[0.18] pointer-events-none"
        viewBox="0 0 100 100"
        fill={accent}
      >
        <rect x="8" y="58" width="14" height="36" rx="2" />
        <rect x="30" y="38" width="14" height="56" rx="2" />
        <rect x="52" y="24" width="14" height="70" rx="2" />
        <rect x="74" y="10" width="14" height="84" rx="2" />
      </svg>
    );
  }
  if (pattern === "chevron") {
    return (
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.13] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="cover-chev" width="28" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M0 15 L14 4 L28 15"
              fill="none"
              stroke={accent}
              strokeWidth="1.4"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cover-chev)" />
      </svg>
    );
  }
  return (
    <svg
      className="absolute inset-0 h-full w-full opacity-[0.16] pointer-events-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="cover-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.2" fill={accent} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#cover-dots)" />
    </svg>
  );
}

export function BookCoverArtwork({
  title,
  fiscalYear,
  categoryName,
  categoryColor,
  department,
  coverType,
  coverPreset,
  coverImageUrl,
  fileType,
  hasExternalUrl,
  size = "rack",
}: BookCoverArtworkProps) {
  const theme = getCoverTheme(coverPreset);
  const isCustom = coverType === "custom" && Boolean(coverImageUrl);

  const fileBadgeLabel = fileType
    ? fileType.toUpperCase()
    : hasExternalUrl
    ? "LINK"
    : "";

  const isLarge = size === "large";

  // Option 1: Clean unobstructed custom cover artwork (no text or dark scrim over user's designed cover)
  if (isCustom) {
    return (
      <div className="relative w-full h-full overflow-hidden select-none bg-slate-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImageUrl}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Subtle left binding crease for realistic 3D book depth */}
        <div
          className="absolute inset-y-0 left-0 w-3 z-20 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(0,0,0,0.34) 0%, rgba(255,255,255,0.18) 35%, rgba(0,0,0,0.08) 70%, transparent 100%)",
          }}
        />

        {/* Subtle top shelf LED glaze */}
        <div
          className="absolute inset-x-0 top-0 h-6 z-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.14) 0%, transparent 100%)",
          }}
        />

        {/* On rack only: ultra-slim category color accent strip at top + tiny file pill at bottom-right */}
        {size === "rack" && (
          <>
            <div
              className="absolute top-0 inset-x-0 h-[3.5px] z-20"
              style={{ backgroundColor: categoryColor }}
              title={categoryName}
            />
            {fileBadgeLabel && (
              <span className="absolute bottom-1.5 right-1.5 z-20 inline-flex items-center gap-0.5 rounded bg-slate-950/75 border border-white/20 px-1.5 py-0.5 text-[9px] font-heading font-semibold text-white shadow-sm backdrop-blur-xs">
                {fileType === "xlsx" || fileType === "xls" || fileType === "csv" ? (
                  <FileSpreadsheet className="w-2.5 h-2.5" />
                ) : fileType ? (
                  <FileText className="w-2.5 h-2.5" />
                ) : hasExternalUrl ? (
                  <Globe className="w-2.5 h-2.5" />
                ) : (
                  <Paperclip className="w-2.5 h-2.5" />
                )}
                {fileBadgeLabel}
              </span>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between"
      style={{
        background: theme.background,
        color: theme.textColor,
      }}
    >
      {/* Left binding crease shading for tactile book realism */}
      <div
        className="absolute inset-y-0 left-0 w-3.5 z-20 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(255,255,255,0.16) 35%, rgba(0,0,0,0.14) 68%, transparent 100%)",
        }}
      />

      {/* Top LED reflection glaze */}
      <div
        className="absolute inset-x-0 top-0 h-10 z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 100%)",
        }}
      />

      <PatternOverlay pattern={theme.pattern} accent={theme.accent} />

      {/* Top Row: Category color bar */}
      <div
        className={`relative z-20 flex items-start justify-between gap-1.5 ${
          isLarge ? "p-4 pb-2" : "p-2.5 pb-1.5"
        }`}
      >
        <span
          className={`inline-flex items-center gap-1 rounded-sm font-heading font-semibold tracking-tight shadow-sm max-w-[78%] truncate ${
            isLarge ? "px-2.5 py-1 text-xs" : "px-1.5 py-0.5 text-[10px]"
          }`}
          style={{
            backgroundColor: categoryColor,
            color: "#ffffff",
          }}
          title={categoryName}
        >
          <span className="truncate">{categoryName}</span>
        </span>
      </div>

      {/* Center / Lower Title Block */}
      <div
        className={`relative z-20 mt-auto flex flex-col justify-end ${
          isLarge ? "p-4 pt-6 gap-2.5" : "p-2.5 pt-3 gap-1.5"
        }`}
      >
        <div
          className="w-8 h-[3px] rounded-full"
          style={{ backgroundColor: theme.accent }}
        />

        <h4
          className={`font-heading font-bold leading-snug text-white drop-shadow-sm ${
            isLarge
              ? "text-lg line-clamp-4"
              : size === "preview"
              ? "text-xs line-clamp-3"
              : "text-[12px] sm:text-[13px] line-clamp-3"
          }`}
        >
          {title || "ชื่อเรื่องรายงาน"}
        </h4>

        {department && (
          <p
            className={`font-body text-white/80 truncate ${
              isLarge ? "text-xs" : "text-[10px]"
            }`}
          >
            {department}
          </p>
        )}

        <div className="pt-1.5 mt-0.5 border-t border-white/20 flex items-center justify-between gap-1">
          <span
            className={`font-heading font-semibold tracking-wide text-white/95 ${
              isLarge ? "text-xs" : "text-[10px]"
            }`}
          >
            พ.ศ. {fiscalYear}
          </span>

          {fileBadgeLabel && (
            <span
              className={`inline-flex items-center gap-1 rounded bg-black/35 border border-white/20 text-white font-heading font-medium ${
                isLarge ? "px-2 py-0.5 text-[11px]" : "px-1.5 py-0.5 text-[9px]"
              }`}
            >
              {fileType === "xlsx" || fileType === "xls" || fileType === "csv" ? (
                <FileSpreadsheet className="w-2.5 h-2.5" />
              ) : fileType ? (
                <FileText className="w-2.5 h-2.5" />
              ) : hasExternalUrl ? (
                <Globe className="w-2.5 h-2.5" />
              ) : (
                <Paperclip className="w-2.5 h-2.5" />
              )}
              {fileBadgeLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
