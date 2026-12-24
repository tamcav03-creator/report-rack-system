"use client";

import React, { useState } from "react";
import { AlertTriangle, Calendar, Plus, Trash2, X } from "lucide-react";
import type { FiscalYearItem } from "@/types";

interface YearManagerModalProps {
  isOpen: boolean;
  years: FiscalYearItem[];
  onClose: () => void;
  onChanged: (newYear?: number) => Promise<void>;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function YearManagerModal({
  isOpen,
  years,
  onClose,
  onChanged,
  onNotify,
}: YearManagerModalProps) {
  const [newYearInput, setNewYearInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingYear, setDeletingYear] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleAddYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmed = newYearInput.trim();
    if (!/^\d{4}$/.test(trimmed)) {
      setErrorMsg("กรุณากรอกปี พ.ศ. เป็นตัวเลข 4 หลักเท่านั้น (เช่น 2571)");
      return;
    }
    const yearNum = Number(trimmed);
    if (yearNum < 2400 || yearNum > 2999) {
      setErrorMsg("กรุณาระบุปี พ.ศ. ระหว่าง 2400 ถึง 2999");
      return;
    }
    if (years.some((y) => y.year === yearNum)) {
      setErrorMsg(`ปีงบประมาณ พ.ศ. ${yearNum} มีอยู่ในระบบแล้ว`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/fiscal-years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: yearNum }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "เพิ่มปีงบประมาณไม่สำเร็จ");
      }
      setNewYearInput("");
      await onChanged(yearNum);
      onNotify(`เพิ่มปีงบประมาณ พ.ศ. ${yearNum} เรียบร้อยแล้ว`, "success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteYear = async (fy: FiscalYearItem) => {
    setErrorMsg("");
    if (fy.document_count > 0) {
      setErrorMsg(
        `ไม่สามารถลบ พ.ศ. ${fy.year} ได้ เนื่องจากยังมีเอกสารผูกอยู่จำนวน ${fy.document_count} รายการ กรุณาย้ายหรือลบเอกสารในปีนี้ก่อน`
      );
      return;
    }

    setDeletingYear(fy.year);
    try {
      const res = await fetch(`/api/fiscal-years/${fy.year}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "ลบปีงบประมาณไม่สำเร็จ");
      }
      await onChanged();
      onNotify(`ลบปีงบประมาณ พ.ศ. ${fy.year} เรียบร้อยแล้ว`, "success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setDeletingYear(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="year-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-sky-400" />
            <h3 id="year-modal-title" className="font-heading font-bold text-base">
              จัดการปีงบประมาณ (พ.ศ.)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Add Year Form */}
          <form onSubmit={handleAddYear} className="space-y-2.5">
            <label
              htmlFor="new-fiscal-year-input"
              className="block text-sm font-heading font-semibold text-slate-700"
            >
              เพิ่มปีงบประมาณใหม่ (พ.ศ. 4 หลัก)
            </label>
            <div className="flex gap-2">
              <input
                id="new-fiscal-year-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value.replace(/\D/g, ""))}
                placeholder="เช่น 2571"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-heading text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-heading font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                เพิ่มปี
              </button>
            </div>
          </form>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-body">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Existing Years List */}
          <div className="space-y-2">
            <p className="text-xs font-heading font-semibold text-slate-500 uppercase tracking-wider">
              ปีงบประมาณทั้งหมดในระบบ ({years.length} ปี)
            </p>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {years.map((fy) => {
                const hasDocs = fy.document_count > 0;
                return (
                  <div
                    key={fy.year}
                    className="flex items-center justify-between px-4 py-3 bg-white hover:bg-slate-50 transition"
                  >
                    <div>
                      <p className="font-heading font-bold text-slate-900 text-sm">
                        ปีงบประมาณ พ.ศ. {fy.year}
                      </p>
                      <p className="font-body text-xs text-slate-500">
                        {hasDocs
                          ? `มีเอกสารจัดเก็บอยู่ ${fy.document_count} รายการ`
                          : "ยังไม่มีเอกสารในชั้นวาง"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deletingYear === fy.year || years.length <= 1}
                      onClick={() => handleDeleteYear(fy)}
                      title={
                        hasDocs
                          ? "ยังมีเอกสารผูกอยู่ (ไม่สามารถลบได้จนกว่าจะย้ายหรือลบเอกสาร)"
                          : `ลบปี พ.ศ. ${fy.year}`
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-heading font-medium border transition cursor-pointer disabled:opacity-40 ${
                        hasDocs
                          ? "text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100"
                          : "text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100"
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ลบ
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
