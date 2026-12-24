"use client";

import React, { useState } from "react";
import {
  Building2,
  Calendar,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import type { DocumentItem } from "@/types";
import {
  formatFileSize,
  formatThaiDate,
  STATUS_CONFIG,
} from "@/lib/cover-themes";
import { BookCoverArtwork } from "@/components/rack/BookCoverArtwork";

interface DocumentDetailModalProps {
  document: DocumentItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (doc: DocumentItem) => void;
  onDelete: (doc: DocumentItem) => Promise<void>;
  onShare: (doc: DocumentItem) => void;
}

export function DocumentDetailModal({
  document: doc,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
  onShare,
}: DocumentDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!doc) return null;

  const statusInfo = STATUS_CONFIG[doc.status] ?? STATUS_CONFIG.completed;
  const isLocalFile = doc.file_url.startsWith("/api/files/");
  const downloadHref = doc.file_url
    ? isLocalFile
      ? `${doc.file_url}?download=1&name=${encodeURIComponent(
          doc.file_name || `${doc.title}.${doc.file_type || "pdf"}`
        )}`
      : `${doc.file_url}?download=${encodeURIComponent(
          doc.file_name || `${doc.title}.${doc.file_type || "pdf"}`
        )}`
    : "";

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(doc);
      setConfirmingDelete(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-detail-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs font-heading text-slate-300">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: doc.category_color }}
            />
            <span>รายละเอียดเอกสาร • ปีงบประมาณ พ.ศ. {doc.fiscal_year}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left: Large 3D Book Display */}
            <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-100 border border-slate-200 rounded-2xl p-6">
              <div className="book-3d-shell w-[188px] sm:w-[204px] aspect-[3/4]">
                <div className="book-3d-cover w-full h-full overflow-hidden">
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
                    size="large"
                  />
                </div>
                <div className="book-pages-edge" />
                <div className="book-back-board" />
              </div>
              <div className="book-shelf-shadow max-w-[214px] mt-1" />
            </div>

            {/* Right: Metadata + Actions */}
            <div className="md:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-heading font-semibold text-white"
                    style={{ backgroundColor: doc.category_color }}
                  >
                    {doc.category_name}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-heading font-semibold border"
                    style={{
                      backgroundColor: statusInfo.bg,
                      color: statusInfo.text,
                      borderColor: statusInfo.border,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: statusInfo.dot }}
                    />
                    {statusInfo.label}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-heading font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    พ.ศ. {doc.fiscal_year}
                  </span>
                </div>

                <h3
                  id="doc-detail-title"
                  className="text-lg sm:text-xl font-heading font-bold text-slate-900 leading-snug"
                >
                  {doc.title}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm font-body text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div className="flex items-start gap-2">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[11px] font-heading text-slate-500">
                        หน่วยงาน / ผู้รับผิดชอบ
                      </p>
                      <p className="font-medium text-slate-900">
                        {doc.department || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[11px] font-heading text-slate-500">
                        วันที่เอกสาร
                      </p>
                      <p className="font-medium text-slate-900">
                        {formatThaiDate(doc.report_date)}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-heading font-semibold text-slate-500 mb-1">
                    รายละเอียดโดยย่อ
                  </p>
                  <p className="text-sm font-body text-slate-700 leading-relaxed whitespace-pre-line">
                    {doc.description || "ไม่มีคำอธิบายเพิ่มเติม"}
                  </p>
                </div>

                {/* Attachments & Links */}
                <div className="space-y-2">
                  <p className="text-xs font-heading font-semibold text-slate-500">
                    ไฟล์แนบและลิงก์อ้างอิง
                  </p>
                  {doc.file_url ? (
                    <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-sky-50/70 border border-sky-200">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-5 h-5 text-sky-700 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-heading font-semibold text-slate-900 truncate">
                            {doc.file_name || "เอกสารแนบ"}
                          </p>
                          <p className="text-xs font-body text-slate-600">
                            {doc.file_type.toUpperCase()}{" "}
                            {doc.file_size > 0
                              ? `• ${formatFileSize(doc.file_size)}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={doc.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold text-white bg-sky-600 hover:bg-sky-700 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          เปิดดู
                        </a>
                        <a
                          href={downloadHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          ดาวน์โหลด
                        </a>
                      </div>
                    </div>
                  ) : null}

                  {doc.external_url ? (
                    <a
                      href={doc.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-heading font-semibold text-emerald-800">
                          ลิงก์เอกสารภายนอก
                        </p>
                        <p className="text-xs font-body text-emerald-700 truncate">
                          {doc.external_url}
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-emerald-700 shrink-0" />
                    </a>
                  ) : null}

                  {!doc.file_url && !doc.external_url && (
                    <p className="text-xs font-body text-slate-400 italic">
                      ยังไม่ได้แนบไฟล์หรือลิงก์ภายนอกสำหรับเอกสารนี้
                    </p>
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-4 border-t border-slate-200">
                {confirmingDelete ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    <span className="text-xs font-heading font-semibold text-rose-800">
                      ยืนยันการลบเอกสารนี้ออกจากชั้นวาง?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-700 bg-white border border-slate-300 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="px-3 py-1.5 rounded-lg text-xs font-heading font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                      >
                        {deleting ? "กำลังลบ..." : "ยืนยันลบ"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onShare(doc)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-heading font-semibold text-white bg-sky-600 hover:bg-sky-700 transition cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      แชร์เอกสาร
                    </button>

                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEdit(doc);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-heading font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingDelete(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-heading font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          ลบ
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
