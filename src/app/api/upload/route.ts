import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  isSupabaseConfigured,
  uploadToSupabaseStorage,
} from "@/lib/supabase";

export const dynamic = "force-dynamic";

const ALLOWED_DOCUMENT_EXTS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "csv",
  "txt",
]);

const ALLOWED_COVER_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);

const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_COVER_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "document");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "ไม่พบไฟล์ที่ต้องการอัปโหลด" }, { status: 400 });
    }

    const originalName = file.name || "file";
    const ext = originalName.split(".").pop()?.toLowerCase() || "";

    if (kind === "cover") {
      if (!ALLOWED_COVER_EXTS.has(ext)) {
        return NextResponse.json(
          { error: "รองรับเฉพาะไฟล์รูปหน้าปก JPG, PNG หรือ WEBP เท่านั้น" },
          { status: 400 }
        );
      }
      if (file.size > MAX_COVER_BYTES) {
        return NextResponse.json(
          { error: "ขนาดรูปหน้าปกต้องไม่เกิน 5 MB" },
          { status: 400 }
        );
      }
    } else {
      if (!ALLOWED_DOCUMENT_EXTS.has(ext)) {
        return NextResponse.json(
          {
            error:
              "รองรับเฉพาะไฟล์เอกสาร PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV หรือ TXT เท่านั้น",
          },
          { status: 400 }
        );
      }
      if (file.size > MAX_DOCUMENT_BYTES) {
        return NextResponse.json(
          { error: "ขนาดไฟล์เอกสารต้องไม่เกิน 25 MB" },
          { status: 400 }
        );
      }
    }

    const safePrefix = kind === "cover" ? "cover" : "doc";
    const storedName = `${safePrefix}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload directly to Supabase Storage when configured; otherwise local disk storage
    if (isSupabaseConfigured()) {
      const bucket = kind === "cover" ? "report-covers" : "report-files";
      const publicUrl = await uploadToSupabaseStorage(
        bucket,
        storedName,
        buffer,
        file.type || "application/octet-stream"
      );

      return NextResponse.json({
        url: publicUrl,
        fileName: originalName,
        fileType: ext,
        fileSize: file.size,
        storedName,
        storage: "supabase",
      });
    }

    const { getDb, UPLOADS_DIR } = await import("@/lib/db");
    getDb();
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const destPath = path.join(UPLOADS_DIR, storedName);
    fs.writeFileSync(destPath, buffer);

    return NextResponse.json({
      url: `/api/files/${storedName}`,
      fileName: originalName,
      fileType: ext,
      fileSize: file.size,
      storedName,
      storage: "local",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "อัปโหลดไฟล์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
