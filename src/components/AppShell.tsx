"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Layers,
  Lock,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  ActiveView,
  CategoryItem,
  DocumentItem,
  FiscalYearItem,
} from "@/types";
import { RackControlBar } from "@/components/rack/RackControlBar";
import { SteelRackView } from "@/components/rack/SteelRackView";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { YearManagerModal } from "@/components/modals/YearManagerModal";
import { CategoryManagerModal } from "@/components/modals/CategoryManagerModal";
import { DocumentFormModal } from "@/components/modals/DocumentFormModal";
import { DocumentDetailModal } from "@/components/modals/DocumentDetailModal";
import { AdminLoginModal } from "@/components/modals/AdminLoginModal";
import {
  ShareModal,
  type ShareModalTarget,
} from "@/components/modals/ShareModal";

interface AppShellProps {
  initialYears: FiscalYearItem[];
  initialCategories: CategoryItem[];
  initialDocuments: DocumentItem[];
  initialView?: ActiveView;
  initialYear?: number | "all";
  initialIsAdmin?: boolean;
  usingDefaultPassword?: boolean;
}

interface ToastState {
  id: number;
  message: string;
  type: "success" | "error";
}

export function AppShell({
  initialYears,
  initialCategories,
  initialDocuments,
  initialView = "rack",
  initialYear = "all",
  initialIsAdmin = false,
  usingDefaultPassword = false,
}: AppShellProps) {
  const [activeView, setActiveView] = useState<ActiveView>(initialView);
  const [years, setYears] = useState<FiscalYearItem[]>(initialYears);
  const [categories, setCategories] = useState<CategoryItem[]>(initialCategories);
  const [documents, setDocuments] = useState<DocumentItem[]>(initialDocuments);

  // Admin auth state
  const [isAdmin, setIsAdmin] = useState<boolean>(initialIsAdmin);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);

  // Filters for Rack View
  const [selectedYear, setSelectedYear] = useState<number | "all">(initialYear);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [detailDoc, setDetailDoc] = useState<DocumentItem | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareModalTarget | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      const id = Date.now();
      setToast({ id, message, type });
      setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, 4000);
    },
    []
  );

  // Sync URL params without hard reload
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (activeView === "dashboard") {
      params.set("view", "dashboard");
    }
    if (selectedYear !== "all") {
      params.set("year", String(selectedYear));
    }
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [activeView, selectedYear]);

  const refreshAll = useCallback(async () => {
    const [yearsRes, catsRes, docsRes] = await Promise.all([
      fetch("/api/fiscal-years", { cache: "no-store" }),
      fetch("/api/categories", { cache: "no-store" }),
      fetch("/api/documents", { cache: "no-store" }),
    ]);

    if (yearsRes.ok) {
      const yd = await yearsRes.json();
      setYears(yd.years ?? []);
    }
    if (catsRes.ok) {
      const cd = await catsRes.json();
      setCategories(cd.categories ?? []);
    }
    if (docsRes.ok) {
      const dd = await docsRes.json();
      setDocuments(dd.documents ?? []);
    }
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setIsAdmin(false);
      setYearModalOpen(false);
      setCategoryModalOpen(false);
      setDocFormOpen(false);
      setEditingDoc(null);
      notify("ออกจากระบบผู้ดูแลระบบแล้ว (โหมดผู้เข้าชมทั่วไป)", "success");
    }
  };

  // Filtered documents for Rack View
  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (selectedYear !== "all" && doc.fiscal_year !== selectedYear) return false;
      if (selectedCategoryId !== "all" && doc.category_id !== selectedCategoryId)
        return false;
      if (selectedStatus !== "all" && doc.status !== selectedStatus) return false;
      if (q) {
        const hay = `${doc.title} ${doc.department} ${doc.description} ${doc.category_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, selectedYear, selectedCategoryId, selectedStatus, searchQuery]);

  const handleDeleteDocument = async (doc: DocumentItem) => {
    if (!isAdmin) {
      setLoginModalOpen(true);
      return;
    }
    const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) setIsAdmin(false);
      notify(data.error || "ลบเอกสารไม่สำเร็จ", "error");
      return;
    }
    await refreshAll();
    notify(`ลบเอกสาร "${doc.title}" เรียบร้อยแล้ว`, "success");
  };

  const handleExportJson = () => {
    if (!isAdmin) {
      setLoginModalOpen(true);
      return;
    }
    window.location.href = "/api/backup/export";
    notify("กำลังดาวน์โหลดไฟล์สำรองข้อมูล (.JSON)", "success");
  };

  const handleImportJson = async (file: File) => {
    if (!isAdmin) {
      setLoginModalOpen(true);
      return;
    }
    setIsImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/backup/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) setIsAdmin(false);
        throw new Error(data.error || "นำเข้าไฟล์สำรองไม่สำเร็จ");
      }
      await refreshAll();
      setSelectedYear("all");
      setSelectedCategoryId("all");
      setSelectedStatus("all");
      setSearchQuery("");
      notify(
        `นำเข้าข้อมูลสำเร็จ: ${data.yearsCount} ปีงบประมาณ, ${data.categoriesCount} หมวดหมู่, ${data.documentsCount} เอกสาร`,
        "success"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "ไฟล์ JSON ไม่ถูกต้องหรือไม่สามารถอ่านได้",
        "error"
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleJumpToRackYear = (year: number | "all") => {
    setSelectedYear(year);
    setSelectedCategoryId("all");
    setSelectedStatus("all");
    setSearchQuery("");
    setActiveView("rack");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Global Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-0 sm:h-16 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          {/* Top Row on Mobile: Brand + Admin Auth Trigger */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                <Layers className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <h1 className="font-heading font-bold text-sm sm:text-base text-white truncate leading-tight">
                  ระบบจัดเก็บเอกสารและรายงานประจำปีงบประมาณ
                </h1>
                <p className="text-[11px] font-body text-slate-400 truncate">
                  Report Rack &amp; Dashboard System
                </p>
              </div>
            </div>

            {/* Mobile Admin Button */}
            <div className="sm:hidden shrink-0">
              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  title="ออกจากระบบผู้ดูแลระบบ"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-heading font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>ออก</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  title="เข้าสู่ระบบผู้ดูแลระบบ"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-heading font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:text-white hover:bg-slate-700 transition cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-sky-400" />
                  <span>แอดมิน</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Side: 2 Core Views Switcher + Desktop Admin Auth Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <nav
              aria-label="มุมมองหลักของระบบ"
              className="grid grid-cols-2 sm:flex flex-1 sm:flex-none items-center bg-slate-800/90 border border-slate-700 p-1 rounded-xl shrink-0"
            >
              <button
                type="button"
                onClick={() => setActiveView("rack")}
                className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold transition cursor-pointer ${
                  activeView === "rack"
                    ? "bg-sky-500 text-slate-950 shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>ชั้นวางรายงาน</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView("dashboard")}
                className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold transition cursor-pointer ${
                  activeView === "dashboard"
                    ? "bg-sky-500 text-slate-950 shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>แดชบอร์ดสรุปผล</span>
              </button>
            </nav>

            {/* Desktop Admin Auth Control */}
            <div className="hidden sm:flex items-center shrink-0">
              {isAdmin ? (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-heading font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    ผู้ดูแลระบบ
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="ออกจากระบบผู้ดูแลระบบ"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-rose-600/80 border border-slate-700 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>ออก</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-sky-400" />
                  <span>เข้าสู่ระบบแอดมิน</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {activeView === "rack" ? (
          <>
            <RackControlBar
              years={years}
              categories={categories}
              selectedYear={selectedYear}
              selectedCategoryId={selectedCategoryId}
              selectedStatus={selectedStatus}
              searchQuery={searchQuery}
              isAdmin={isAdmin}
              onYearChange={setSelectedYear}
              onCategoryChange={setSelectedCategoryId}
              onStatusChange={setSelectedStatus}
              onSearchChange={setSearchQuery}
              onOpenAddDocument={() => {
                setEditingDoc(null);
                setDocFormOpen(true);
              }}
              onOpenYearManager={() => setYearModalOpen(true)}
              onOpenCategoryManager={() => setCategoryModalOpen(true)}
            />

            <SteelRackView
              documents={filteredDocuments}
              selectedYear={selectedYear}
              isAdmin={isAdmin}
              onOpenDetail={(doc) => setDetailDoc(doc)}
              onShareDocument={(doc) =>
                setShareTarget({ mode: "document", document: doc })
              }
              onOpenAddDocument={() => {
                setEditingDoc(null);
                setDocFormOpen(true);
              }}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              isImporting={isImporting}
            />
          </>
        ) : (
          <DashboardView
            years={years}
            categories={categories}
            documents={documents}
            onJumpToRackYear={handleJumpToRackYear}
            onShareSummary={(year) => setShareTarget({ mode: "dashboard", year })}
          />
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="py-4 text-center text-xs font-body text-slate-500">
        ระบบจัดเก็บเอกสารและรายงานประจำปีงบประมาณ (Report Rack &amp; Dashboard System) •{" "}
        {isAdmin ? "โหมดผู้ดูแลระบบ" : "สำหรับเปิดดูและดาวน์โหลดเอกสาร"}
      </footer>

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={loginModalOpen}
        usingDefaultPassword={usingDefaultPassword}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={() => {
          setIsAdmin(true);
          notify("เข้าสู่ระบบผู้ดูแลระบบเรียบร้อยแล้ว สามารถเพิ่ม แก้ไข และลบข้อมูลได้", "success");
        }}
      />

      {/* Admin-only Management Modals */}
      {isAdmin && (
        <>
          <YearManagerModal
            isOpen={yearModalOpen}
            years={years}
            onClose={() => setYearModalOpen(false)}
            onChanged={async (newYear) => {
              await refreshAll();
              if (newYear) {
                setSelectedYear(newYear);
              } else if (
                selectedYear !== "all" &&
                !years.some((y) => y.year === selectedYear)
              ) {
                setSelectedYear("all");
              }
            }}
            onNotify={notify}
          />

          <CategoryManagerModal
            isOpen={categoryModalOpen}
            categories={categories}
            onClose={() => setCategoryModalOpen(false)}
            onChanged={async () => {
              await refreshAll();
            }}
            onNotify={notify}
          />

          <DocumentFormModal
            isOpen={docFormOpen}
            editingDoc={editingDoc}
            years={years}
            categories={categories}
            defaultYear={selectedYear}
            onClose={() => {
              setDocFormOpen(false);
              setEditingDoc(null);
            }}
            onSaved={async (doc, isNew) => {
              await refreshAll();
              if (isNew && selectedYear !== "all" && selectedYear !== doc.fiscal_year) {
                setSelectedYear(doc.fiscal_year);
              }
              notify(
                isNew
                  ? `เพิ่มเอกสาร "${doc.title}" ขึ้นชั้นวาง พ.ศ. ${doc.fiscal_year} แล้ว`
                  : `บันทึกการแก้ไข "${doc.title}" เรียบร้อยแล้ว`,
                "success"
              );
            }}
          />
        </>
      )}

      {/* Public & Admin Detail Modal */}
      <DocumentDetailModal
        document={detailDoc}
        isAdmin={isAdmin}
        onClose={() => setDetailDoc(null)}
        onEdit={(doc) => {
          if (!isAdmin) return;
          setEditingDoc(doc);
          setDocFormOpen(true);
        }}
        onDelete={handleDeleteDocument}
        onShare={(doc) => setShareTarget({ mode: "document", document: doc })}
      />

      <ShareModal
        target={shareTarget}
        documents={documents}
        categories={categories}
        onClose={() => setShareTarget(null)}
        onNotify={notify}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm font-heading font-medium ${
            toast.type === "error"
              ? "bg-rose-950 text-rose-100 border-rose-700"
              : "bg-slate-900 text-white border-slate-700"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 text-xs sm:text-sm leading-snug">
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="ปิดการแจ้งเตือน"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
