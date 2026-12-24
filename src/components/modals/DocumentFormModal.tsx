"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Palette,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CategoryItem,
  DocumentFormPayload,
  DocumentItem,
  DocumentStatus,
  FiscalYearItem,
} from "@/types";
import { COVER_THEMES, formatFileSize } from "@/lib/cover-themes";
import { compressCoverImage } from "@/lib/image-compress";
import { BookCoverArtwork } from "@/components/rack/BookCoverArtwork";

interface DocumentFormModalProps {
  isOpen: boolean;
  editingDoc: DocumentItem | null;
  years: FiscalYearItem[];
  categories: CategoryItem[];
  defaultYear: number | "all";
  onClose: () => void;
  onSaved: (doc: DocumentItem, isNew: boolean) => Promise<void>;
}

export function DocumentFormModal({
  isOpen,
  editingDoc,
  years,
  categories,
  defaultYear,
  onClose,
  onSaved,
}: DocumentFormModalProps) {
  const fallbackYear =
    defaultYear !== "all"
      ? defaultYear
      : years[0]?.year ?? 2569;

  const fallbackCategory = categories[0]?.id ?? "";

  const [title, setTitle] = useState("");
  const [fiscalYear, setFiscalYear] = useState<number>(fallbackYear);
  const [categoryId, setCategoryId] = useState<string>(fallbackCategory);
  const [status, setStatus] = useState<DocumentStatus>("completed");
  const [department, setDepartment] = useState("");
  const [reportDate, setReportDate] = useState("");
  const [description, setDescription] = useState("");

  const [fileUrl, setFileUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [externalUrl, setExternalUrl] = useState("");

  const [coverType, setCoverType] = useState<"preset" | "custom">("preset");
  const [coverPreset, setCoverPreset] = useState("steel-navy");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [compressNote, setCompressNote] = useState("");

  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg("");
    setCompressNote("");

    if (editingDoc) {
      setTitle(editingDoc.title);
      setFiscalYear(editingDoc.fiscal_year);
      setCategoryId(editingDoc.category_id);
      setStatus(editingDoc.status);
      setDepartment(editingDoc.department);
      setReportDate(editingDoc.report_date);
      setDescription(editingDoc.description);
      setFileUrl(editingDoc.file_url);
      setFileName(editingDoc.file_name);
      setFileType(editingDoc.file_type);
      setFileSize(editingDoc.file_size);
      setExternalUrl(editingDoc.external_url);
      setCoverType(editingDoc.cover_type);
      setCoverPreset(editingDoc.cover_preset || "steel-navy");
      setCoverImageUrl(editingDoc.cover_image_url);
    } else {
      setTitle("");
      setFiscalYear(
        defaultYear !== "all" ? defaultYear : years[0]?.year ?? 2569
      );
      setCategoryId(categories[0]?.id ?? "");
      setStatus("completed");
      setDepartment("");
      setReportDate(new Date().toISOString().slice(0, 10));
      setDescription("");
      setFileUrl("");
      setFileName("");
      setFileType("");
      setFileSize(0);
      setExternalUrl("");
      setCoverType("preset");
      setCoverPreset("steel-navy");
      setCoverImageUrl("");
    }
  }, [isOpen, editingDoc, defaultYear, years, categories]);

  if (!isOpen) return null;

  const activeCategory = categories.find((c) => c.id === categoryId);

  const handleDocumentFileUpload = async (file: File) => {
    setErrorMsg("");
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "document");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปโหลดไฟล์เอกสารไม่สำเร็จ");

      setFileUrl(data.url);
      setFileName(data.fileName);
      setFileType(data.fileType);
      setFileSize(data.fileSize);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "อัปโหลดไฟล์ไม่สำเร็จ");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCoverUpload = async (rawFile: File) => {
    setErrorMsg("");
    setCompressNote("");
    setUploadingCover(true);
    try {
      const compressed = await compressCoverImage(rawFile, 540, 720, 0.82);

      const fd = new FormData();
      fd.append("file", compressed.file);
      fd.append("kind", "cover");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปโหลดรูปหน้าปกไม่สำเร็จ");

      setCoverImageUrl(data.url);
      setCoverType("custom");
      setCompressNote(
        `ย่อขนาดอัตโนมัติสำเร็จ: ${compressed.width}×${compressed.height} px (${formatFileSize(
          compressed.originalSize
        )} → ${formatFileSize(compressed.compressedSize)})`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "อัปโหลดรูปหน้าปกไม่สำเร็จ");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!title.trim()) {
      setErrorMsg("กรุณาระบุชื่อเรื่องเอกสาร/รายงาน");
      return;
    }
    if (!fiscalYear) {
      setErrorMsg("กรุณาเลือกปีงบประมาณ");
      return;
    }
    if (!categoryId) {
      setErrorMsg("กรุณาเลือกหมวดหมู่");
      return;
    }
    if (
      externalUrl.trim() &&
      !/^https?:\/\//i.test(externalUrl.trim())
    ) {
      setErrorMsg("ลิงก์ภายนอกต้องขึ้นต้นด้วย http:// หรือ https://");
      return;
    }

    const payload: DocumentFormPayload = {
      title: title.trim(),
      fiscal_year: Number(fiscalYear),
      category_id: categoryId,
      status,
      department: department.trim(),
      report_date: reportDate,
      description: description.trim(),
      file_url: fileUrl,
      file_name: fileName,
      file_type: fileType,
      file_size: fileSize,
      external_url: externalUrl.trim(),
      cover_type: coverType === "custom" && coverImageUrl ? "custom" : "preset",
      cover_preset: coverPreset,
      cover_image_url: coverImageUrl,
    };

    setSaving(true);
    try {
      const url = editingDoc
        ? `/api/documents/${editingDoc.id}`
        : "/api/documents";
      const method = editingDoc ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "บันทึกข้อมูลไม่สำเร็จ");

      await onSaved(data.document, !editingDoc);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-form-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <h3 id="doc-form-modal-title" className="font-heading font-bold text-base sm:text-lg">
              {editingDoc ? "แก้ไขข้อมูลเอกสาร / รายงาน" : "เพิ่มเอกสาร / รายงานใหม่ขึ้นชั้นวาง"}
            </h3>
            <p className="text-xs text-slate-400 font-body">
              รองรับการอัปโหลดไฟล์เอกสารจริง (PDF, DOCX, XLSX), ลิงก์ภายนอก และออกแบบหน้าปก 3 มิติ
            </p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-body">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Metadata & File Upload */}
            <div className="lg:col-span-8 space-y-4">
              {/* Title */}
              <div>
                <label
                  htmlFor="doc-title"
                  className="block text-sm font-heading font-semibold text-slate-800 mb-1"
                >
                  ชื่อเรื่องเอกสาร / รายงาน <span className="text-rose-600">*</span>
                </label>
                <input
                  id="doc-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น รายงานผลการดำเนินงานประจำปีงบประมาณ พ.ศ. 2569"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>

              {/* Year + Category + Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="doc-year"
                    className="block text-xs font-heading font-semibold text-slate-700 mb-1"
                  >
                    ปีงบประมาณ (พ.ศ.) <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="doc-year"
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-heading text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  >
                    {years.map((fy) => (
                      <option key={fy.year} value={fy.year}>
                        พ.ศ. {fy.year}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="doc-category"
                    className="block text-xs font-heading font-semibold text-slate-700 mb-1"
                  >
                    หมวดหมู่ <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="doc-category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-heading text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="doc-status"
                    className="block text-xs font-heading font-semibold text-slate-700 mb-1"
                  >
                    สถานะเอกสาร
                  </label>
                  <select
                    id="doc-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-heading text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  >
                    <option value="completed">เสร็จสมบูรณ์</option>
                    <option value="in_progress">กำลังดำเนินการ</option>
                    <option value="draft">ฉบับร่าง</option>
                  </select>
                </div>
              </div>

              {/* Department + Report Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="doc-department"
                    className="block text-xs font-heading font-semibold text-slate-700 mb-1"
                  >
                    หน่วยงาน / ผู้รับผิดชอบ
                  </label>
                  <input
                    id="doc-department"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="เช่น กองยุทธศาสตร์และแผนงาน"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doc-date"
                    className="block text-xs font-heading font-semibold text-slate-700 mb-1"
                  >
                    วันที่เอกสาร
                  </label>
                  <input
                    id="doc-date"
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="doc-description"
                  className="block text-xs font-heading font-semibold text-slate-700 mb-1"
                >
                  รายละเอียดโดยย่อ
                </label>
                <textarea
                  id="doc-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="สรุปสาระสำคัญ ขอบเขต หรือหมายเหตุประกอบเอกสาร..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>

              {/* File Upload + External Link Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5">
                <p className="text-xs font-heading font-bold text-slate-800 uppercase tracking-wide">
                  ไฟล์เอกสารแนบ หรือ ลิงก์ภายนอก
                </p>

                {/* Real Document File Upload */}
                <div>
                  {fileUrl ? (
                    <div className="flex items-center justify-between gap-3 bg-white border border-emerald-200 rounded-xl px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-heading font-semibold text-slate-900 truncate">
                            {fileName || "ไฟล์เอกสารแนบ"}
                          </p>
                          <p className="text-xs font-body text-slate-500">
                            {fileType.toUpperCase()}{" "}
                            {fileSize > 0 ? `• ${formatFileSize(fileSize)}` : ""}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFileUrl("");
                          setFileName("");
                          setFileType("");
                          setFileSize(0);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-heading font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        นำออก
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col sm:flex-row items-center justify-center gap-2.5 border-2 border-dashed border-slate-300 hover:border-sky-500 bg-white rounded-xl px-4 py-4 cursor-pointer transition">
                      {uploadingFile ? (
                        <Loader2 className="w-5 h-5 text-sky-600 animate-spin" />
                      ) : (
                        <Upload className="w-5 h-5 text-sky-600" />
                      )}
                      <div className="text-center sm:text-left">
                        <p className="text-sm font-heading font-semibold text-slate-800">
                          {uploadingFile
                            ? "กำลังอัปโหลดไฟล์เอกสาร..."
                            : "คลิกเพื่อเลือกไฟล์เอกสารอัปโหลดจริง"}
                        </p>
                        <p className="text-xs font-body text-slate-500">
                          รองรับ PDF, DOCX, XLSX, PPTX, CSV, TXT (ไม่เกิน 25 MB)
                        </p>
                      </div>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt"
                        className="hidden"
                        disabled={uploadingFile}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleDocumentFileUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* External URL */}
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="หรือวางลิงก์ภายนอก เช่น https://drive.google.com/..."
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Live 3D Book Cover Preview + Cover Selector */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-slate-900 rounded-2xl p-4 flex flex-col items-center">
                <p className="text-[11px] font-heading font-semibold uppercase tracking-widest text-sky-300 mb-3">
                  ตัวอย่างปกบนชั้นวาง 3 มิติ
                </p>
                <div className="book-3d-shell w-[154px] aspect-[3/4] mb-1">
                  <div className="book-3d-cover w-full h-full overflow-hidden">
                    <BookCoverArtwork
                      title={title || "ตัวอย่างชื่อเรื่องรายงาน"}
                      fiscalYear={fiscalYear}
                      categoryName={activeCategory?.name || "หมวดหมู่"}
                      categoryColor={activeCategory?.color || "#0284c7"}
                      department={department || "หน่วยงานรับผิดชอบ"}
                      coverType={coverType}
                      coverPreset={coverPreset}
                      coverImageUrl={coverImageUrl}
                      fileType={fileType}
                      hasExternalUrl={Boolean(externalUrl)}
                      size="preview"
                    />
                  </div>
                  <div className="book-pages-edge" />
                  <div className="book-back-board" />
                </div>
                <div className="book-shelf-shadow max-w-[162px]" />
              </div>

              {/* Cover Mode Switch */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCoverType("preset")}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-heading font-semibold transition cursor-pointer ${
                      coverType === "preset"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    ธีมสำเร็จรูป
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverType("custom")}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-heading font-semibold transition cursor-pointer ${
                      coverType === "custom"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    อัปโหลดรูปปก
                  </button>
                </div>

                {coverType === "preset" ? (
                  <div className="grid grid-cols-2 gap-2">
                    {COVER_THEMES.map((theme) => {
                      const active = coverPreset === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setCoverPreset(theme.id)}
                          className={`relative rounded-lg p-2 pr-6 text-left border-2 transition cursor-pointer overflow-hidden ${
                            active
                              ? "border-sky-600 ring-2 ring-sky-500/30"
                              : "border-transparent hover:border-slate-300"
                          }`}
                          style={{ background: theme.background }}
                        >
                          <span className="block text-[11px] font-heading font-semibold text-white truncate">
                            {theme.name}
                          </span>
                          {active && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-300 hover:border-sky-500 bg-white rounded-xl p-4 cursor-pointer transition text-center">
                      {uploadingCover ? (
                        <Loader2 className="w-5 h-5 text-sky-600 animate-spin" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-sky-600" />
                      )}
                      <span className="text-xs font-heading font-semibold text-slate-800">
                        {uploadingCover
                          ? "กำลังย่อขนาดและอัปโหลด..."
                          : "เลือกรูปหน้าปก (JPG / PNG / WEBP)"}
                      </span>
                      <span className="text-[11px] font-body text-slate-500">
                        ระบบจะย่อขนาดและบีบอัดให้อัตโนมัติ
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingCover}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleCoverUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {compressNote && (
                      <p className="text-[11px] font-body text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                        {compressNote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-heading font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving || uploadingFile || uploadingCover}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-heading font-semibold text-white bg-slate-900 hover:bg-sky-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {editingDoc ? "บันทึกการแก้ไข" : "บันทึกขึ้นชั้นวาง"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
