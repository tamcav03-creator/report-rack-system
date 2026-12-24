import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Layers,
} from "lucide-react";
import { getDocumentById } from "@/lib/store";
import {
  formatFileSize,
  formatThaiDate,
  STATUS_CONFIG,
} from "@/lib/cover-themes";
import { BookCoverArtwork } from "@/components/rack/BookCoverArtwork";

export const dynamic = "force-dynamic";

export default async function ShareDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const doc = await getDocumentById(id);

  if (!doc) {
    notFound();
  }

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

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500 text-slate-950 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="font-heading font-bold text-sm leading-tight">
                ระบบจัดเก็บเอกสารและรายงานประจำปีงบประมาณ
              </p>
              <p className="text-[11px] text-slate-400 font-body">
                หน้าแชร์เอกสารสาธารณะ
              </p>
            </div>
          </div>

          <Link
            href={`/?year=${doc.fiscal_year}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            ไปที่ชั้นวาง พ.ศ. {doc.fiscal_year}
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-900 rounded-2xl p-6">
              <div className="book-3d-shell w-[195px] aspect-[3/4]">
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
              <div className="book-shelf-shadow max-w-[205px] mt-1" />
            </div>

            <div className="md:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-3 py-1 rounded-full text-xs font-heading font-semibold text-white"
                  style={{ backgroundColor: doc.category_color }}
                >
                  {doc.category_name}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-semibold border"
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
                <span className="px-3 py-1 rounded-full text-xs font-heading font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  ปีงบประมาณ พ.ศ. {doc.fiscal_year}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 leading-snug">
                {doc.title}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-body bg-slate-50 border border-slate-200 rounded-xl p-4">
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

              <div className="space-y-1.5">
                <h2 className="text-xs font-heading font-bold text-slate-500 uppercase">
                  รายละเอียดโดยย่อ
                </h2>
                <p className="text-sm font-body text-slate-700 leading-relaxed whitespace-pre-line">
                  {doc.description || "ไม่มีคำอธิบายเพิ่มเติม"}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                {doc.file_url && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-sky-50 border border-sky-200">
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
                    <div className="flex items-center gap-2">
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-heading font-semibold text-white bg-sky-600 hover:bg-sky-700 transition"
                      >
                        <Eye className="w-4 h-4" />
                        เปิดดูเอกสาร
                      </a>
                      <a
                        href={downloadHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-heading font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 transition"
                      >
                        <Download className="w-4 h-4" />
                        ดาวน์โหลด
                      </a>
                    </div>
                  </div>
                )}

                {doc.external_url && (
                  <a
                    href={doc.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-heading font-bold text-emerald-800">
                        เปิดลิงก์เอกสารภายนอก
                      </p>
                      <p className="text-xs font-body text-emerald-700 truncate">
                        {doc.external_url}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-emerald-700 shrink-0" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
