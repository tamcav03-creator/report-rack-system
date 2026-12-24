"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Mail,
  MessageCircle,
  QrCode,
  Send,
  Share2,
  Smartphone,
  X,
} from "lucide-react";
import type { CategoryItem, DocumentItem } from "@/types";
import { formatThaiDate, STATUS_CONFIG } from "@/lib/cover-themes";
import {
  buildDashboardShareText,
  buildDocumentShareText,
  getDocumentShareUrl,
  getSharePlatformUrls,
} from "@/lib/share-helpers";
import { BookCoverArtwork } from "@/components/rack/BookCoverArtwork";

export type ShareModalTarget =
  | { mode: "document"; document: DocumentItem }
  | { mode: "dashboard"; year: number | "all" };

interface ShareModalProps {
  target: ShareModalTarget | null;
  documents: DocumentItem[];
  categories: CategoryItem[];
  onClose: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function ShareModal({
  target,
  documents,
  categories,
  onClose,
  onNotify,
}: ShareModalProps) {
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [messageText, setMessageText] = useState("");
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [canWebShare, setCanWebShare] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      setCanWebShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    }
  }, []);

  const shareUrl = useMemo(() => {
    if (!target) return "";
    if (target.mode === "document") {
      return getDocumentShareUrl(target.document, origin);
    }
    return target.year === "all"
      ? `${origin}/?view=dashboard`
      : `${origin}/?year=${target.year}`;
  }, [target, origin]);

  const shareTitle = useMemo(() => {
    if (!target) return "";
    if (target.mode === "document") {
      return `${target.document.title} (พ.ศ. ${target.document.fiscal_year})`;
    }
    return target.year === "all"
      ? "สรุปภาพรวมรายงานทุกปีงบประมาณ"
      : `สรุปรายงานประจำปีงบประมาณ พ.ศ. ${target.year}`;
  }, [target]);

  useEffect(() => {
    if (!target) return;
    if (target.mode === "document") {
      setMessageText(buildDocumentShareText(target.document, shareUrl));
    } else {
      setMessageText(
        buildDashboardShareText(documents, categories, target.year, origin)
      );
    }
    setCopiedText(false);
    setCopiedLink(false);
  }, [target, shareUrl, documents, categories, origin]);

  // Dashboard summary stats for PNG card
  const dashboardStats = useMemo(() => {
    if (!target || target.mode !== "dashboard") return null;
    const filtered =
      target.year === "all"
        ? documents
        : documents.filter((d) => d.fiscal_year === target.year);
    const completed = filtered.filter((d) => d.status === "completed").length;
    const inProgress = filtered.filter((d) => d.status === "in_progress").length;
    const draft = filtered.filter((d) => d.status === "draft").length;

    const topCategories = categories
      .map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        count: filtered.filter((d) => d.category_id === c.id).length,
      }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      total: filtered.length,
      completed,
      inProgress,
      draft,
      topCategories,
    };
  }, [target, documents, categories]);

  if (!target) return null;

  const platformUrls = getSharePlatformUrls(messageText, shareUrl, shareTitle);

  const copyToClipboard = async (text: string, type: "text" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "text") {
        setCopiedText(true);
        setTimeout(() => setCopiedText(false), 2000);
        onNotify("คัดลอกข้อความสรุปลงคลิปบอร์ดแล้ว", "success");
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        onNotify("คัดลอกลิงก์เอกสารแล้ว", "success");
      }
    } catch {
      onNotify("ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกด้วยตนเอง", "error");
    }
  };

  const handleMessengerShare = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      onNotify(
        "คัดลอกข้อความลงคลิปบอร์ดอัตโนมัติแล้ว กำลังเปิด Facebook Messenger...",
        "success"
      );
    } catch {
      // Proceed to open Messenger anyway
    }
    window.open(platformUrls.messenger, "_blank", "noopener,noreferrer");
  };

  const handleWebShare = async () => {
    if (!canWebShare) {
      await copyToClipboard(messageText, "text");
      return;
    }
    try {
      await navigator.share({
        title: shareTitle,
        text: messageText,
        url: shareUrl,
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleDownloadPngCard = async () => {
    if (!cardRef.current) return;
    setExportingPng(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#0f172a",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      const slug =
        target.mode === "document"
          ? `report-card-${target.document.fiscal_year}-${target.document.id}`
          : `dashboard-summary-${target.year}`;
      a.download = `${slug}.png`;
      a.click();
      onNotify("สร้างและดาวน์โหลดการ์ดสรุปรายงาน (.PNG) เรียบร้อยแล้ว", "success");
    } catch {
      onNotify("ไม่สามารถสร้างภาพ PNG ได้ กรุณาลองใหม่อีกครั้ง", "error");
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5 text-sky-400" />
            <div>
              <h3 id="share-modal-title" className="font-heading font-bold text-base">
                {target.mode === "document"
                  ? "แชร์เอกสารไปยังแอปภายนอก"
                  : target.year === "all"
                  ? "แชร์สรุปภาพรวมทุกปีงบประมาณ"
                  : `แชร์สรุปรายงานปีงบประมาณ พ.ศ. ${target.year}`}
              </h3>
              <p className="text-[11px] font-body text-slate-400">
                ปรับแต่งข้อความ แชร์เข้า LINE / Messenger / Social สร้างการ์ด PNG หรือสแกน QR Code
              </p>
            </div>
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Editable Message + Platform Buttons + QR Code */}
          <div className="lg:col-span-6 space-y-4">
            {/* Editable Message Box */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="share-message-textarea"
                  className="text-xs font-heading font-bold text-slate-700"
                >
                  ข้อความสรุปก่อนกดส่ง (แก้ไขได้)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(messageText, "text")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-heading font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                  >
                    {copiedText ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedText ? "คัดลอกแล้ว" : "คัดลอกข้อความ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(shareUrl, "link")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-heading font-semibold bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <LinkIcon className="w-3.5 h-3.5" />
                    )}
                    {copiedLink ? "คัดลอกลิงก์แล้ว" : "คัดลอกลิงก์"}
                  </button>
                </div>
              </div>
              <textarea
                id="share-message-textarea"
                rows={6}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50/70 text-xs sm:text-sm font-body text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            {/* External Share Platform Grid */}
            <div className="space-y-2">
              <p className="text-xs font-heading font-bold text-slate-700">
                เลือกช่องทางแชร์ด่วน
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <a
                  href={platformUrls.line}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#06C755] hover:brightness-95 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  LINE
                </a>

                <button
                  type="button"
                  onClick={handleMessengerShare}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#0084FF] hover:brightness-95 transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Messenger
                </button>

                <a
                  href={platformUrls.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#1877F2] hover:brightness-95 transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  Facebook
                </a>

                <a
                  href={platformUrls.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#25D366] hover:brightness-95 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>

                <a
                  href={platformUrls.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#229ED9] hover:brightness-95 transition"
                >
                  <Send className="w-4 h-4" />
                  Telegram
                </a>

                <a
                  href={platformUrls.email}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-slate-700 hover:bg-slate-800 transition"
                >
                  <Mail className="w-4 h-4" />
                  Email
                </a>
              </div>

              <button
                type="button"
                onClick={handleWebShare}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-heading font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-sky-700" />
                {canWebShare
                  ? "แชร์ผ่านเมนูในเครื่อง (Web Share API)"
                  : "คัดลอกข้อความเพื่อแชร์ลงแอปในเครื่อง"}
              </button>
            </div>

            {/* Automatic QR Code Box */}
            {shareUrl && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-4">
                <div className="bg-white p-2 rounded-lg border border-slate-200 shrink-0">
                  <QRCodeSVG
                    value={shareUrl}
                    size={86}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-slate-800">
                    <QrCode className="w-4 h-4 text-sky-600" />
                    QR Code สำหรับสแกนเปิดเอกสาร
                  </div>
                  <p className="text-[11px] font-body text-slate-500 break-all line-clamp-2">
                    {shareUrl}
                  </p>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-sky-700 hover:underline"
                  >
                    ทดสอบเปิดลิงก์ปลายทาง
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Visual Summary Card PNG Preview & Download */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-slate-700">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                การ์ดสรุปรายงานสำหรับส่งเข้ากลุ่มแชท (.PNG)
              </span>
            </div>

            {/* Capturable PNG Card */}
            <div className="bg-slate-100 border border-slate-200 rounded-2xl p-3 flex items-center justify-center">
              <div
                ref={cardRef}
                className="w-full max-w-[420px] rounded-xl overflow-hidden text-white shadow-xl"
                style={{
                  background:
                    "linear-gradient(150deg, #0f172a 0%, #1e293b 58%, #0f172a 100%)",
                  border: "1px solid #334155",
                }}
              >
                {/* Card Top Steel Strip */}
                <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-700/80 flex items-center justify-between">
                  <span className="text-[10px] font-heading font-bold uppercase tracking-[0.18em] text-sky-300">
                    REPORT RACK SYSTEM
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/30 text-[11px] font-heading font-bold text-sky-200">
                    {target.mode === "document"
                      ? `พ.ศ. ${target.document.fiscal_year}`
                      : target.year === "all"
                      ? "รวมทุกปี พ.ศ."
                      : `พ.ศ. ${target.year}`}
                  </span>
                </div>

                {target.mode === "document" ? (
                  <div className="p-4 flex gap-4 items-center">
                    <div className="w-[104px] aspect-[3/4] shrink-0 rounded overflow-hidden shadow-lg border border-white/15">
                      <BookCoverArtwork
                        title={target.document.title}
                        fiscalYear={target.document.fiscal_year}
                        categoryName={target.document.category_name}
                        categoryColor={target.document.category_color}
                        department={target.document.department}
                        coverType={target.document.cover_type}
                        coverPreset={target.document.cover_preset}
                        coverImageUrl={target.document.cover_image_url}
                        fileType={target.document.file_type}
                        hasExternalUrl={Boolean(target.document.external_url)}
                        size="preview"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <span
                        className="inline-block px-2 py-0.5 rounded text-[10px] font-heading font-semibold text-white"
                        style={{ backgroundColor: target.document.category_color }}
                      >
                        {target.document.category_name}
                      </span>
                      <h4 className="font-heading font-bold text-sm leading-snug text-white line-clamp-3">
                        {target.document.title}
                      </h4>
                      <div className="text-[11px] font-body text-slate-300 space-y-0.5">
                        {target.document.department && (
                          <p className="truncate">
                            หน่วยงาน: {target.document.department}
                          </p>
                        )}
                        <p>
                          สถานะ:{" "}
                          {STATUS_CONFIG[target.document.status]?.label ??
                            target.document.status}
                        </p>
                        {target.document.report_date && (
                          <p>วันที่: {formatThaiDate(target.document.report_date)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 space-y-3.5">
                    <div>
                      <h4 className="font-heading font-bold text-base text-white">
                        {target.year === "all"
                          ? "สรุปภาพรวมรายงานทุกปีงบประมาณ"
                          : `สรุปรายงานประจำปีงบประมาณ พ.ศ. ${target.year}`}
                      </h4>
                      <p className="text-[11px] font-body text-slate-300">
                        ข้อมูลอัปเดตล่าสุดจากระบบจัดเก็บเอกสารและรายงาน
                      </p>
                    </div>

                    {dashboardStats && (
                      <>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-2.5 text-center">
                            <p className="text-lg font-heading font-bold text-sky-300">
                              {dashboardStats.total}
                            </p>
                            <p className="text-[10px] font-heading text-slate-300">
                              ทั้งหมด
                            </p>
                          </div>
                          <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-2.5 text-center">
                            <p className="text-lg font-heading font-bold text-emerald-400">
                              {dashboardStats.completed}
                            </p>
                            <p className="text-[10px] font-heading text-slate-300">
                              เสร็จสมบูรณ์
                            </p>
                          </div>
                          <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-2.5 text-center">
                            <p className="text-lg font-heading font-bold text-amber-400">
                              {dashboardStats.inProgress + dashboardStats.draft}
                            </p>
                            <p className="text-[10px] font-heading text-slate-300">
                              ดำเนินการ/ร่าง
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {dashboardStats.topCategories.map((cat) => (
                            <div
                              key={cat.id}
                              className="flex items-center justify-between text-[11px] bg-slate-900/60 px-2.5 py-1.5 rounded-lg"
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: cat.color }}
                                />
                                <span className="truncate font-body text-slate-200">
                                  {cat.name}
                                </span>
                              </span>
                              <span className="font-heading font-bold text-white shrink-0 ml-2">
                                {cat.count} เล่ม
                              </span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Card Bottom QR Footer */}
                <div className="px-4 py-2.5 bg-slate-950/80 border-t border-slate-700/70 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-body text-slate-400 truncate">
                    สแกน QR Code เพื่อเปิดดูรายงานฉบับเต็ม
                  </span>
                  <div className="bg-white p-1 rounded shrink-0">
                    <QRCodeSVG value={shareUrl} size={38} level="L" />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={exportingPng}
              onClick={handleDownloadPngCard}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-heading font-bold text-white bg-slate-900 hover:bg-sky-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {exportingPng ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {exportingPng
                ? "กำลังสร้างภาพการ์ดสรุป..."
                : "ดาวน์โหลดการ์ดสรุปรายงาน (.PNG)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
