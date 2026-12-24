"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  Edit3,
  Plus,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import type { CategoryItem } from "@/types";
import { CATEGORY_COLOR_SWATCHES } from "@/lib/cover-themes";

interface CategoryManagerModalProps {
  isOpen: boolean;
  categories: CategoryItem[];
  onClose: () => void;
  onChanged: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function CategoryManagerModal({
  isOpen,
  categories,
  onClose,
  onChanged,
  onNotify,
}: CategoryManagerModalProps) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#0284c7");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#0284c7");

  // Safe Delete state (when category still has documents)
  const [deletingCat, setDeletingCat] = useState<CategoryItem | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!newName.trim()) {
      setErrorMsg("กรุณาระบุชื่อหมวดหมู่");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), color: newColor }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เพิ่มหมวดหมู่ไม่สำเร็จ");
      setNewName("");
      await onChanged();
      onNotify(`เพิ่มหมวดหมู่ "${data.category.name}" เรียบร้อยแล้ว`, "success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (cat: CategoryItem) => {
    setErrorMsg("");
    setDeletingCat(null);
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color);
  };

  const handleSaveEdit = async (id: string) => {
    setErrorMsg("");
    if (!editName.trim()) {
      setErrorMsg("กรุณาระบุชื่อหมวดหมู่");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), color: editColor }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "แก้ไขหมวดหมู่ไม่สำเร็จ");
      setEditingId(null);
      await onChanged();
      onNotify("อัปเดตชื่อและสีหมวดหมู่แล้ว (ซิงก์บนชั้นวางและแดชบอร์ดทันที)", "success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  };

  const initiateDelete = (cat: CategoryItem) => {
    setErrorMsg("");
    setEditingId(null);
    if (categories.length <= 1) {
      setErrorMsg("ไม่สามารถลบหมวดหมู่สุดท้ายของระบบได้");
      return;
    }
    const fallback = categories.find((c) => c.id !== cat.id);
    setDeletingCat(cat);
    setReassignTargetId(fallback?.id ?? "");
  };

  const confirmDelete = async () => {
    if (!deletingCat) return;
    setErrorMsg("");
    setBusy(true);
    try {
      const query =
        deletingCat.document_count > 0
          ? `?reassignTo=${encodeURIComponent(reassignTargetId)}`
          : "";
      const res = await fetch(`/api/categories/${deletingCat.id}${query}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ลบหมวดหมู่ไม่สำเร็จ");
      const moved = Number(data.movedCount ?? 0);
      setDeletingCat(null);
      await onChanged();
      onNotify(
        moved > 0
          ? `ลบหมวดหมู่และย้ายเอกสารจำนวน ${moved} รายการไปยังหมวดหมู่ปลายทางแล้ว`
          : "ลบหมวดหมู่เรียบร้อยแล้ว",
        "success"
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Tags className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 id="category-modal-title" className="font-heading font-bold text-base">
                จัดการหมวดหมู่เอกสาร
              </h3>
              <p className="text-[11px] text-slate-400 font-body">
                การเปลี่ยนชื่อหรือสีจะอัปเดตบนชั้นวางและกราฟโดนัทในแดชบอร์ดอัตโนมัติ
              </p>
            </div>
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

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Add New Category Form */}
          <form
            onSubmit={handleCreate}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <p className="text-xs font-heading font-bold text-slate-700">
              เพิ่มหมวดหมู่ใหม่
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="color"
                  aria-label="เลือกสีหมวดหมู่ใหม่"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-slate-300 p-0.5 bg-white cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="ชื่อหมวดหมู่ เช่น รายงานสิ่งแวดล้อม..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-heading font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                เพิ่มหมวดหมู่
              </button>
            </div>
            {/* Swatch Bar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setNewColor(swatch)}
                  aria-label={`เลือกสี ${swatch}`}
                  className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                    newColor.toLowerCase() === swatch.toLowerCase()
                      ? "border-slate-900 scale-110"
                      : "border-white shadow-xs"
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </form>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-body">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Safe Delete Confirmation Panel */}
          {deletingCat && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-sm font-body text-amber-950">
                  <p className="font-heading font-bold">
                    ยืนยันการลบหมวดหมู่ &ldquo;{deletingCat.name}&rdquo;
                  </p>
                  {deletingCat.document_count > 0 ? (
                    <p className="text-xs mt-1">
                      หมวดหมู่นี้มีเอกสารใช้งานอยู่{" "}
                      <strong>{deletingCat.document_count} รายการ</strong>{" "}
                      กรุณาเลือกหมวดหมู่ปลายทางเพื่อย้ายเอกสารทั้งหมดโดยข้อมูลไม่สูญหาย:
                    </p>
                  ) : (
                    <p className="text-xs mt-1">
                      หมวดหมู่นี้ยังไม่มีเอกสารใช้งาน สามารถลบออกได้ทันที
                    </p>
                  )}
                </div>
              </div>

              {deletingCat.document_count > 0 && (
                <select
                  value={reassignTargetId}
                  onChange={(e) => setReassignTargetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm font-heading text-slate-900"
                >
                  {categories
                    .filter((c) => c.id !== deletingCat.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        ย้ายเอกสารไปที่: {c.name}
                      </option>
                    ))}
                </select>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingCat(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={confirmDelete}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-heading font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                >
                  {deletingCat.document_count > 0
                    ? "ย้ายเอกสารและลบหมวดหมู่"
                    : "ยืนยันการลบ"}
                </button>
              </div>
            </div>
          )}

          {/* Category List */}
          <div className="space-y-2">
            <p className="text-xs font-heading font-semibold text-slate-500 uppercase tracking-wider">
              หมวดหมู่ทั้งหมด ({categories.length})
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {categories.map((cat) => {
                const isEditing = editingId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="px-4 py-3 bg-white hover:bg-slate-50/70 transition"
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={editColor}
                            onChange={(e) => setEditColor(e.target.value)}
                            className="w-9 h-9 rounded-lg border border-slate-300 p-0.5 bg-white cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-sky-400 text-sm font-body text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveEdit(cat.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-heading font-semibold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            บันทึก
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {CATEGORY_COLOR_SWATCHES.map((swatch) => (
                            <button
                              key={swatch}
                              type="button"
                              onClick={() => setEditColor(swatch)}
                              className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                                editColor.toLowerCase() === swatch.toLowerCase()
                                  ? "border-slate-900 scale-110"
                                  : "border-white"
                              }`}
                              style={{ backgroundColor: swatch }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full shrink-0 ring-2 ring-offset-1 ring-slate-200"
                            style={{ backgroundColor: cat.color }}
                          />
                          <div className="min-w-0">
                            <p className="font-heading font-semibold text-sm text-slate-900 truncate">
                              {cat.name}
                            </p>
                            <p className="font-body text-xs text-slate-500">
                              {cat.document_count} รายการ • สี {cat.color.toUpperCase()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            แก้ไข
                          </button>
                          <button
                            type="button"
                            disabled={categories.length <= 1}
                            onClick={() => initiateDelete(cat)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-heading font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            ลบ
                          </button>
                        </div>
                      </div>
                    )}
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
