import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type {
  BackupPayload,
  CategoryItem,
  DocumentFormPayload,
  DocumentItem,
  DocumentStatus,
  FiscalYearItem,
} from "@/types";

const STORAGE_ROOT = process.env.VERCEL
  ? path.join("/tmp", "report-rack-storage")
  : path.join(process.cwd(), "storage");
export const DATA_DIR = path.join(STORAGE_ROOT, "data");
export const UPLOADS_DIR = path.join(STORAGE_ROOT, "uploads");
const DB_PATH = path.join(DATA_DIR, "report-rack.db");

declare global {
  var __reportRackDb: DatabaseSync | undefined;
}

function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function createSamplePdfIfMissing(filename: string, titleAscii: string) {
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) return;

  // Minimal valid single-page PDF document for realistic demo viewing/downloading
  const bodyText = `BT /F1 18 Tf 50 740 Td (Report Rack & Dashboard System) Tj 0 -30 Td /F1 13 Tf (${titleAscii}) Tj 0 -24 Td /F1 11 Tf (Sample official PDF document stored on server.) Tj ET`;
  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(bodyText, "utf8")} >>\nstream\n${bodyText}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objs.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  fs.writeFileSync(fullPath, pdf, "utf8");
}

function toPlain<T>(row: Record<string, unknown>): T {
  return { ...row } as unknown as T;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS fiscal_years (
      year INTEGER PRIMARY KEY,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      fiscal_year INTEGER NOT NULL,
      category_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'in_progress', 'draft')),
      department TEXT NOT NULL DEFAULT '',
      report_date TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      file_url TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      file_type TEXT NOT NULL DEFAULT '',
      file_size INTEGER NOT NULL DEFAULT 0,
      external_url TEXT NOT NULL DEFAULT '',
      cover_type TEXT NOT NULL DEFAULT 'preset' CHECK (cover_type IN ('preset', 'custom')),
      cover_preset TEXT NOT NULL DEFAULT 'steel-navy',
      cover_image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (fiscal_year) REFERENCES fiscal_years(year) ON DELETE RESTRICT,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_documents_year ON documents(fiscal_year);
    CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category_id);
    CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
  `);
}

function seedInitialData(db: DatabaseSync) {
  const yearCountRow = db.prepare("SELECT COUNT(*) as count FROM fiscal_years").get();
  if (Number(yearCountRow?.count ?? 0) > 0) return;

  createSamplePdfIfMissing(
    "sample-annual-report-2569.pdf",
    "Annual Performance Report FY 2569"
  );
  createSamplePdfIfMissing(
    "sample-budget-summary-2569.pdf",
    "Budget Execution & Financial Summary FY 2569"
  );
  createSamplePdfIfMissing(
    "sample-strategy-plan-2570.pdf",
    "5-Year Digital Transformation Master Plan FY 2570"
  );

  const now = new Date().toISOString();

  db.exec("BEGIN");
  try {
    const insertYear = db.prepare(
      "INSERT INTO fiscal_years (year, created_at) VALUES (?, ?)"
    );
    for (const yr of [2568, 2569, 2570]) {
      insertYear.run(yr, now);
    }

    const categories = [
      { id: "cat-annual", name: "รายงานประจำปี", color: "#0284c7", sort_order: 1 },
      { id: "cat-budget", name: "งบประมาณและการเงิน", color: "#059669", sort_order: 2 },
      { id: "cat-strategy", name: "แผนยุทธศาสตร์และนโยบาย", color: "#d97706", sort_order: 3 },
      { id: "cat-kpi", name: "ผลการดำเนินงานและ KPI", color: "#e11d48", sort_order: 4 },
      { id: "cat-research", name: "งานวิจัยและมาตรฐานวิชาการ", color: "#0d9488", sort_order: 5 },
    ];

    const insertCat = db.prepare(
      `INSERT INTO categories (id, name, color, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const c of categories) {
      insertCat.run(c.id, c.name, c.color, c.sort_order, now, now);
    }

    const samplePdf1Size = fs.statSync(
      path.join(UPLOADS_DIR, "sample-annual-report-2569.pdf")
    ).size;
    const samplePdf2Size = fs.statSync(
      path.join(UPLOADS_DIR, "sample-budget-summary-2569.pdf")
    ).size;
    const samplePdf3Size = fs.statSync(
      path.join(UPLOADS_DIR, "sample-strategy-plan-2570.pdf")
    ).size;

    const sampleDocs: Array<{
      id: string;
      title: string;
      fiscal_year: number;
      category_id: string;
      status: DocumentStatus;
      department: string;
      report_date: string;
      description: string;
      file_url: string;
      file_name: string;
      file_type: string;
      file_size: number;
      external_url: string;
      cover_preset: string;
    }> = [
      // ปีงบประมาณ 2569 (7 เล่ม)
      {
        id: "doc-2569-01",
        title: "รายงานประจำปีงบประมาณ พ.ศ. 2569 (ฉบับสมบูรณ์)",
        fiscal_year: 2569,
        category_id: "cat-annual",
        status: "completed",
        department: "กองยุทธศาสตร์และแผนงาน",
        report_date: "2026-09-30",
        description:
          "สรุปผลการดำเนินงานสำคัญ ผลสัมฤทธิ์ตามตัวชี้วัดหลัก โครงการเด่น และความก้าวหน้าการพัฒนาองค์กรประจำปีงบประมาณ พ.ศ. 2569",
        file_url: "/api/files/sample-annual-report-2569.pdf",
        file_name: "รายงานประจำปี_2569.pdf",
        file_type: "pdf",
        file_size: samplePdf1Size,
        external_url: "",
        cover_preset: "steel-navy",
      },
      {
        id: "doc-2569-02",
        title: "รายงานผลการใช้จ่ายงบประมาณและการเบิกจ่ายไตรมาส 4",
        fiscal_year: 2569,
        category_id: "cat-budget",
        status: "completed",
        department: "กลุ่มงานการเงินและบัญชี",
        report_date: "2026-09-25",
        description:
          "รายละเอียดการเบิกจ่ายงบประจำ งบลงทุน อัตราการเบิกจ่ายสะสมเทียบเป้าหมาย และข้อเสนอแนะเชิงบริหารงบประมาณ",
        file_url: "/api/files/sample-budget-summary-2569.pdf",
        file_name: "สรุปงบประมาณ_Q4_2569.pdf",
        file_type: "pdf",
        file_size: samplePdf2Size,
        external_url: "",
        cover_preset: "emerald-ledger",
      },
      {
        id: "doc-2569-03",
        title: "รายงานประเมินผลตัวชี้วัดคำรับรองการปฏิบัติราชการ (KPI)",
        fiscal_year: 2569,
        category_id: "cat-kpi",
        status: "completed",
        department: "กลุ่มพัฒนาระบบบริหาร",
        report_date: "2026-09-18",
        description:
          "ผลคะแนนประเมินตัวชี้วัดระดับองค์กรและระดับสำนัก พร้อมวิเคราะห์จุดแข็งและแนวทางยกระดับประสิทธิภาพในปีถัดไป",
        file_url: "/api/files/sample-annual-report-2569.pdf",
        file_name: "ประเมินผล_KPI_2569.pdf",
        file_type: "pdf",
        file_size: samplePdf1Size,
        external_url: "",
        cover_preset: "crimson-kpi",
      },
      {
        id: "doc-2569-04",
        title: "แผนปฏิบัติการดิจิทัลและการปรับปรุงบริการประชาชน",
        fiscal_year: 2569,
        category_id: "cat-strategy",
        status: "in_progress",
        department: "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร",
        report_date: "2026-08-12",
        description:
          "กรอบการเปลี่ยนผ่านสู่ระบบบริการอิเล็กทรอนิกส์ (e-Service) การเชื่อมโยงข้อมูลกลาง และมาตรฐานความมั่นคงปลอดภัยไซเบอร์",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "https://www.dga.or.th",
        cover_preset: "amber-executive",
      },
      {
        id: "doc-2569-05",
        title: "การศึกษาวิจัยความพึงพอใจของผู้รับบริการและผู้มีส่วนได้ส่วนเสีย",
        fiscal_year: 2569,
        category_id: "cat-research",
        status: "completed",
        department: "ฝ่ายวิจัยและประเมินผลนโยบาย",
        report_date: "2026-07-28",
        description:
          "ผลสำรวจเชิงปริมาณและเชิงคุณภาพจากกลุ่มตัวอย่างทั่วประเทศกว่า 3,200 ราย เพื่อนำไปปรับปรุงคุณภาพงานบริการ",
        file_url: "/api/files/sample-annual-report-2569.pdf",
        file_name: "วิจัยความพึงพอใจ_2569.pdf",
        file_type: "pdf",
        file_size: samplePdf1Size,
        external_url: "",
        cover_preset: "teal-research",
      },
      {
        id: "doc-2569-06",
        title: "รายงานการตรวจสอบภายในและการบริหารความเสี่ยงองค์กร",
        fiscal_year: 2569,
        category_id: "cat-budget",
        status: "in_progress",
        department: "หน่วยตรวจสอบภายใน",
        report_date: "2026-08-30",
        description:
          "การประเมินการควบคุมภายใน ความเสี่ยงด้านการปฏิบัติงานและเทคโนโลยี พร้อมมาตรการป้องกันและติดตามผล",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "",
        cover_preset: "slate-minimal",
      },
      {
        id: "doc-2569-07",
        title: "คู่มือมาตรฐานการปฏิบัติงาน (SOP) ระบบจัดเก็บเอกสารดิจิทัล",
        fiscal_year: 2569,
        category_id: "cat-research",
        status: "draft",
        department: "สำนักงานเลขานุการกรม",
        report_date: "2026-09-05",
        description:
          "ร่างแนวทางปฏิบัติสำหรับการจัดหมวดหมู่ การตั้งชื่อไฟล์ การควบคุมเวอร์ชัน และการสำรองข้อมูลเอกสารราชการ",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "",
        cover_preset: "cobalt-blueprint",
      },

      // ปีงบประมาณ 2568 (5 เล่ม)
      {
        id: "doc-2568-01",
        title: "รายงานประจำปีงบประมาณ พ.ศ. 2568",
        fiscal_year: 2568,
        category_id: "cat-annual",
        status: "completed",
        department: "กองยุทธศาสตร์และแผนงาน",
        report_date: "2025-09-30",
        description:
          "ประมวลผลสำเร็จของภารกิจหลัก โครงการพัฒนาพื้นที่ และสถิติการให้บริการประชาชนประจำปีงบประมาณ 2568",
        file_url: "/api/files/sample-annual-report-2569.pdf",
        file_name: "รายงานประจำปี_2568.pdf",
        file_type: "pdf",
        file_size: samplePdf1Size,
        external_url: "",
        cover_preset: "steel-navy",
      },
      {
        id: "doc-2568-02",
        title: "รายงานการเงินและงบแสดงฐานะการเงินประจำปี 2568",
        fiscal_year: 2568,
        category_id: "cat-budget",
        status: "completed",
        department: "กลุ่มงานการเงินและบัญชี",
        report_date: "2025-10-15",
        description:
          "งบแสดงฐานะการเงิน งบแสดงผลการดำเนินงานทางการเงิน และหมายเหตุประกอบงบการเงินที่ผ่านการตรวจสอบแล้ว",
        file_url: "/api/files/sample-budget-summary-2569.pdf",
        file_name: "งบการเงิน_2568.pdf",
        file_type: "pdf",
        file_size: samplePdf2Size,
        external_url: "",
        cover_preset: "emerald-ledger",
      },
      {
        id: "doc-2568-03",
        title: "สรุปผลการประเมินคุณธรรมและความโปร่งใส (ITA) ประจำปี 2568",
        fiscal_year: 2568,
        category_id: "cat-kpi",
        status: "completed",
        department: "กลุ่มงานจริยธรรมและธรรมาภิบาล",
        report_date: "2025-08-22",
        description:
          "วิเคราะห์ผลคะแนนการประเมิน ITA รายตัวชี้วัด ทั้งแบบวัด IIT, EIT และ OIT พร้อมแผนยกระดับความโปร่งใส",
        file_url: "/api/files/sample-annual-report-2569.pdf",
        file_name: "ผลประเมิน_ITA_2568.pdf",
        file_type: "pdf",
        file_size: samplePdf1Size,
        external_url: "",
        cover_preset: "crimson-kpi",
      },
      {
        id: "doc-2568-04",
        title: "รายงานทบทวนแผนยุทธศาสตร์องค์กรระยะกลาง",
        fiscal_year: 2568,
        category_id: "cat-strategy",
        status: "completed",
        department: "กองยุทธศาสตร์และแผนงาน",
        report_date: "2025-06-19",
        description:
          "การทบทวนทิศทางยุทธศาสตร์ วิเคราะห์สภาพแวดล้อม SWOT และปรับปรุงโครงการเรือธงให้สอดคล้องกับนโยบายชาติ",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "",
        cover_preset: "bronze-archive",
      },
      {
        id: "doc-2568-05",
        title: "บทวิเคราะห์ข้อมูลเปิดภาครัฐและการใช้ประโยชน์เชิงพื้นที่",
        fiscal_year: 2568,
        category_id: "cat-research",
        status: "completed",
        department: "ฝ่ายวิเคราะห์ข้อมูลและนวัตกรรม",
        report_date: "2025-07-11",
        description:
          "สรุปชุดข้อมูลเปิดที่เผยแพร่และกรณีศึกษาการนำข้อมูลไปใช้วางแผนพัฒนาท้องถิ่นและเศรษฐกิจดิจิทัล",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "https://data.go.th",
        cover_preset: "teal-research",
      },

      // ปีงบประมาณ 2570 (4 เล่ม)
      {
        id: "doc-2570-01",
        title: "แผนแม่บทการเปลี่ยนผ่านสู่ดิจิทัลระยะ 5 ปี (พ.ศ. 2570–2574)",
        fiscal_year: 2570,
        category_id: "cat-strategy",
        status: "in_progress",
        department: "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร",
        report_date: "2026-10-05",
        description:
          "วิสัยทัศน์และแผนงานโครงสร้างพื้นฐานคลาวด์ ปัญญาประดิษฐ์สำหรับบริการภาครัฐ และการพัฒนาทักษะบุคลากรดิจิทัล",
        file_url: "/api/files/sample-strategy-plan-2570.pdf",
        file_name: "แผนแม่บทดิจิทัล_2570.pdf",
        file_type: "pdf",
        file_size: samplePdf3Size,
        external_url: "",
        cover_preset: "amber-executive",
      },
      {
        id: "doc-2570-02",
        title: "คำของบประมาณรายจ่ายประจำปีงบประมาณ พ.ศ. 2570",
        fiscal_year: 2570,
        category_id: "cat-budget",
        status: "in_progress",
        department: "กลุ่มงานแผนงบประมาณ",
        report_date: "2026-10-12",
        description:
          "รายละเอียดคำของบประมาณแยกตามแผนงานยุทธศาสตร์ แผนงานพื้นฐาน และรายการครุภัณฑ์-สิ่งก่อสร้างสำคัญ",
        file_url: "/api/files/sample-budget-summary-2569.pdf",
        file_name: "คำของบประมาณ_2570.pdf",
        file_type: "pdf",
        file_size: samplePdf2Size,
        external_url: "",
        cover_preset: "emerald-ledger",
      },
      {
        id: "doc-2570-03",
        title: "กรอบตัวชี้วัดผลการดำเนินงานประจำปีงบประมาณ พ.ศ. 2570",
        fiscal_year: 2570,
        category_id: "cat-kpi",
        status: "draft",
        department: "กลุ่มพัฒนาระบบบริหาร",
        report_date: "2026-11-01",
        description:
          "ร่างคำนิยามตัวชี้วัด ค่าเป้าหมายรายไตรมาส และแนวทางการรายงานผลผ่านแดชบอร์ดผู้บริหาร",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "",
        cover_preset: "crimson-kpi",
      },
      {
        id: "doc-2570-04",
        title: "เค้าโครงรายงานประจำปีงบประมาณ พ.ศ. 2570 และแนวทางการจัดทำ",
        fiscal_year: 2570,
        category_id: "cat-annual",
        status: "draft",
        department: "กองยุทธศาสตร์และแผนงาน",
        report_date: "2026-11-10",
        description:
          "กำหนดโครงสร้างบทสารบัญ ปฏิทินการรวบรวมข้อมูลจากทุกหน่วยงาน และมาตรฐานอินโฟกราฟิกสำหรับรายงานประจำปี 2570",
        file_url: "",
        file_name: "",
        file_type: "",
        file_size: 0,
        external_url: "",
        cover_preset: "cobalt-blueprint",
      },
    ];

    const insertDoc = db.prepare(`
      INSERT INTO documents (
        id, title, fiscal_year, category_id, status, department, report_date,
        description, file_url, file_name, file_type, file_size, external_url,
        cover_type, cover_preset, cover_image_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'preset', ?, '', ?, ?)
    `);

    for (const d of sampleDocs) {
      insertDoc.run(
        d.id,
        d.title,
        d.fiscal_year,
        d.category_id,
        d.status,
        d.department,
        d.report_date,
        d.description,
        d.file_url,
        d.file_name,
        d.file_type,
        d.file_size,
        d.external_url,
        d.cover_preset,
        now,
        now
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__reportRackDb) {
    ensureDirectories();
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    seedInitialData(db);
    globalThis.__reportRackDb = db;
  }
  return globalThis.__reportRackDb;
}

// ---------------- Fiscal Years ----------------

export function getFiscalYears(): FiscalYearItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT fy.year, fy.created_at, COUNT(d.id) AS document_count
       FROM fiscal_years fy
       LEFT JOIN documents d ON d.fiscal_year = fy.year
       GROUP BY fy.year
       ORDER BY fy.year DESC`
    )
    .all();

  return rows.map((row) => ({
    year: Number(row.year),
    created_at: String(row.created_at),
    document_count: Number(row.document_count ?? 0),
  }));
}

export function createFiscalYear(year: number): FiscalYearItem {
  if (!Number.isInteger(year) || year < 2400 || year > 2999) {
    throw new Error("กรุณาระบุปีงบประมาณ พ.ศ. เป็นตัวเลข 4 หลักที่ถูกต้อง (เช่น 2571)");
  }
  const db = getDb();
  const existing = db
    .prepare("SELECT year FROM fiscal_years WHERE year = ?")
    .get(year);
  if (existing) {
    throw new Error(`ปีงบประมาณ พ.ศ. ${year} มีอยู่ในระบบแล้ว`);
  }
  const now = new Date().toISOString();
  db.prepare("INSERT INTO fiscal_years (year, created_at) VALUES (?, ?)").run(
    year,
    now
  );
  return { year, created_at: now, document_count: 0 };
}

export function deleteFiscalYear(year: number): void {
  const db = getDb();
  const existing = db
    .prepare("SELECT year FROM fiscal_years WHERE year = ?")
    .get(year);
  if (!existing) {
    throw new Error(`ไม่พบปีงบประมาณ พ.ศ. ${year}`);
  }
  const countRow = db
    .prepare("SELECT COUNT(*) AS count FROM documents WHERE fiscal_year = ?")
    .get(year);
  const docCount = Number(countRow?.count ?? 0);
  if (docCount > 0) {
    throw new Error(
      `ไม่สามารถลบปีงบประมาณ พ.ศ. ${year} ได้ เนื่องจากยังมีเอกสารผูกอยู่จำนวน ${docCount} รายการ กรุณาย้ายหรือลบเอกสารก่อน`
    );
  }
  const totalYearsRow = db
    .prepare("SELECT COUNT(*) AS count FROM fiscal_years")
    .get();
  if (Number(totalYearsRow?.count ?? 0) <= 1) {
    throw new Error("ไม่สามารถลบปีงบประมาณสุดท้ายของระบบได้");
  }
  db.prepare("DELETE FROM fiscal_years WHERE year = ?").run(year);
}

// ---------------- Categories ----------------

export function getCategories(): CategoryItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.color, c.sort_order, c.created_at, c.updated_at,
              COUNT(d.id) AS document_count
       FROM categories c
       LEFT JOIN documents d ON d.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.created_at ASC`
    )
    .all();

  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    color: String(row.color),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    document_count: Number(row.document_count ?? 0),
  }));
}

export function createCategory(name: string, color: string): CategoryItem {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("กรุณาระบุชื่อหมวดหมู่");
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    throw new Error("รหัสสีหมวดหมู่ไม่ถูกต้อง (ต้องเป็นรูปแบบ #RRGGBB)");
  }

  const db = getDb();
  const duplicate = db
    .prepare("SELECT id FROM categories WHERE LOWER(name) = LOWER(?)")
    .get(trimmedName);
  if (duplicate) {
    throw new Error(`หมวดหมู่ "${trimmedName}" มีอยู่ในระบบแล้ว`);
  }

  const maxOrderRow = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM categories")
    .get();
  const nextOrder = Number(maxOrderRow?.max_order ?? 0) + 1;

  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO categories (id, name, color, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, trimmedName, color, nextOrder, now, now);

  return {
    id,
    name: trimmedName,
    color,
    sort_order: nextOrder,
    created_at: now,
    updated_at: now,
    document_count: 0,
  };
}

export function updateCategory(
  id: string,
  updates: { name?: string; color?: string }
): CategoryItem {
  const db = getDb();
  const current = db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(id);
  if (!current) {
    throw new Error("ไม่พบหมวดหมู่ที่ต้องการแก้ไข");
  }

  const nextName =
    updates.name !== undefined ? updates.name.trim() : String(current.name);
  const nextColor =
    updates.color !== undefined ? updates.color : String(current.color);

  if (!nextName) {
    throw new Error("กรุณาระบุชื่อหมวดหมู่");
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(nextColor)) {
    throw new Error("รหัสสีหมวดหมู่ไม่ถูกต้อง");
  }

  const dup = db
    .prepare("SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?")
    .get(nextName, id);
  if (dup) {
    throw new Error(`หมวดหมู่ "${nextName}" มีอยู่ในระบบแล้ว`);
  }

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE categories SET name = ?, color = ?, updated_at = ? WHERE id = ?"
  ).run(nextName, nextColor, now, id);

  const countRow = db
    .prepare("SELECT COUNT(*) AS count FROM documents WHERE category_id = ?")
    .get(id);

  return {
    id,
    name: nextName,
    color: nextColor,
    sort_order: Number(current.sort_order ?? 0),
    created_at: String(current.created_at),
    updated_at: now,
    document_count: Number(countRow?.count ?? 0),
  };
}

export function deleteCategoryWithReassign(
  id: string,
  reassignToCategoryId?: string
): { movedCount: number } {
  const db = getDb();
  const target = db.prepare("SELECT id FROM categories WHERE id = ?").get(id);
  if (!target) {
    throw new Error("ไม่พบหมวดหมู่ที่ต้องการลบ");
  }

  const totalCatsRow = db
    .prepare("SELECT COUNT(*) AS count FROM categories")
    .get();
  if (Number(totalCatsRow?.count ?? 0) <= 1) {
    throw new Error("ไม่สามารถลบหมวดหมู่สุดท้ายของระบบได้");
  }

  const countRow = db
    .prepare("SELECT COUNT(*) AS count FROM documents WHERE category_id = ?")
    .get(id);
  const docCount = Number(countRow?.count ?? 0);

  if (docCount > 0) {
    if (!reassignToCategoryId || reassignToCategoryId === id) {
      throw new Error(
        `หมวดหมู่นี้มีเอกสารใช้งานอยู่ ${docCount} รายการ กรุณาเลือกหมวดหมู่ปลายทางเพื่อย้ายเอกสารก่อนลบ`
      );
    }
    const dest = db
      .prepare("SELECT id FROM categories WHERE id = ?")
      .get(reassignToCategoryId);
    if (!dest) {
      throw new Error("ไม่พบหมวดหมู่ปลายทางที่เลือก");
    }
  }

  db.exec("BEGIN");
  try {
    if (docCount > 0 && reassignToCategoryId) {
      const now = new Date().toISOString();
      db.prepare(
        "UPDATE documents SET category_id = ?, updated_at = ? WHERE category_id = ?"
      ).run(reassignToCategoryId, now, id);
    }
    db.prepare("DELETE FROM categories WHERE id = ?").run(id);
    db.exec("COMMIT");
    return { movedCount: docCount };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// ---------------- Documents ----------------

export function getDocuments(filters?: {
  year?: number | "all";
  categoryId?: string;
  status?: string;
  search?: string;
}): DocumentItem[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters?.year && filters.year !== "all") {
    conditions.push("d.fiscal_year = ?");
    params.push(filters.year);
  }
  if (filters?.categoryId && filters.categoryId !== "all") {
    conditions.push("d.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters?.status && filters.status !== "all") {
    conditions.push("d.status = ?");
    params.push(filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    conditions.push(
      "(d.title LIKE ? OR d.department LIKE ? OR d.description LIKE ? OR c.name LIKE ?)"
    );
    params.push(q, q, q, q);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT d.*, c.name AS category_name, c.color AS category_color
       FROM documents d
       INNER JOIN categories c ON c.id = d.category_id
       ${whereClause}
       ORDER BY d.fiscal_year DESC, d.report_date DESC, d.created_at DESC`
    )
    .all(...params);

  return rows.map((row) => toPlain<DocumentItem>(row));
}

export function getDocumentById(id: string): DocumentItem | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT d.*, c.name AS category_name, c.color AS category_color
       FROM documents d
       INNER JOIN categories c ON c.id = d.category_id
       WHERE d.id = ?`
    )
    .get(id);
  return row ? toPlain<DocumentItem>(row) : null;
}

export function createDocument(payload: DocumentFormPayload): DocumentItem {
  const title = payload.title?.trim();
  if (!title) throw new Error("กรุณาระบุชื่อเรื่องเอกสาร");
  if (!Number.isInteger(payload.fiscal_year)) {
    throw new Error("กรุณาเลือกปีงบประมาณ");
  }
  if (!payload.category_id) {
    throw new Error("กรุณาเลือกหมวดหมู่");
  }

  const db = getDb();
  const yearExists = db
    .prepare("SELECT year FROM fiscal_years WHERE year = ?")
    .get(payload.fiscal_year);
  if (!yearExists) {
    throw new Error(`ไม่พบปีงบประมาณ พ.ศ. ${payload.fiscal_year}`);
  }

  const catExists = db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .get(payload.category_id);
  if (!catExists) {
    throw new Error("ไม่พบหมวดหมู่ที่เลือก");
  }

  const id = `doc-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO documents (
      id, title, fiscal_year, category_id, status, department, report_date,
      description, file_url, file_name, file_type, file_size, external_url,
      cover_type, cover_preset, cover_image_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    title,
    payload.fiscal_year,
    payload.category_id,
    payload.status || "completed",
    payload.department?.trim() || "",
    payload.report_date?.trim() || "",
    payload.description?.trim() || "",
    payload.file_url?.trim() || "",
    payload.file_name?.trim() || "",
    payload.file_type?.trim() || "",
    Number(payload.file_size || 0),
    payload.external_url?.trim() || "",
    payload.cover_type === "custom" ? "custom" : "preset",
    payload.cover_preset || "steel-navy",
    payload.cover_image_url?.trim() || "",
    now,
    now
  );

  const created = getDocumentById(id);
  if (!created) throw new Error("สร้างเอกสารไม่สำเร็จ");
  return created;
}

export function updateDocument(
  id: string,
  payload: DocumentFormPayload
): DocumentItem {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM documents WHERE id = ?").get(id);
  if (!existing) {
    throw new Error("ไม่พบเอกสารที่ต้องการแก้ไข");
  }

  const title = payload.title?.trim();
  if (!title) throw new Error("กรุณาระบุชื่อเรื่องเอกสาร");

  const yearExists = db
    .prepare("SELECT year FROM fiscal_years WHERE year = ?")
    .get(payload.fiscal_year);
  if (!yearExists) {
    throw new Error(`ไม่พบปีงบประมาณ พ.ศ. ${payload.fiscal_year}`);
  }

  const catExists = db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .get(payload.category_id);
  if (!catExists) {
    throw new Error("ไม่พบหมวดหมู่ที่เลือก");
  }

  const now = new Date().toISOString();

  db.prepare(
    `UPDATE documents SET
      title = ?, fiscal_year = ?, category_id = ?, status = ?, department = ?,
      report_date = ?, description = ?, file_url = ?, file_name = ?,
      file_type = ?, file_size = ?, external_url = ?, cover_type = ?,
      cover_preset = ?, cover_image_url = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    title,
    payload.fiscal_year,
    payload.category_id,
    payload.status || "completed",
    payload.department?.trim() || "",
    payload.report_date?.trim() || "",
    payload.description?.trim() || "",
    payload.file_url?.trim() || "",
    payload.file_name?.trim() || "",
    payload.file_type?.trim() || "",
    Number(payload.file_size || 0),
    payload.external_url?.trim() || "",
    payload.cover_type === "custom" ? "custom" : "preset",
    payload.cover_preset || "steel-navy",
    payload.cover_image_url?.trim() || "",
    now,
    id
  );

  const updated = getDocumentById(id);
  if (!updated) throw new Error("แก้ไขเอกสารไม่สำเร็จ");
  return updated;
}

export function deleteDocument(id: string): void {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM documents WHERE id = ?").get(id);
  if (!existing) {
    throw new Error("ไม่พบเอกสารที่ต้องการลบ");
  }
  db.prepare("DELETE FROM documents WHERE id = ?").run(id);
}

// ---------------- Backup Export / Import ----------------

export function exportBackupData(): BackupPayload {
  const db = getDb();
  const years = db
    .prepare("SELECT year, created_at FROM fiscal_years ORDER BY year DESC")
    .all()
    .map((r) => ({
      year: Number(r.year),
      created_at: String(r.created_at),
    }));

  const categories = db
    .prepare(
      "SELECT id, name, color, sort_order, created_at, updated_at FROM categories ORDER BY sort_order ASC"
    )
    .all()
    .map((r) => toPlain<BackupPayload["categories"][number]>(r));

  const documents = db
    .prepare("SELECT * FROM documents ORDER BY fiscal_year DESC, created_at DESC")
    .all()
    .map((r) => toPlain<BackupPayload["documents"][number]>(r));

  return {
    version: "1.0.0",
    exported_at: new Date().toISOString(),
    fiscal_years: years,
    categories,
    documents,
  };
}

export function importBackupData(payload: BackupPayload): {
  yearsCount: number;
  categoriesCount: number;
  documentsCount: number;
} {
  if (
    !payload ||
    !Array.isArray(payload.fiscal_years) ||
    !Array.isArray(payload.categories) ||
    !Array.isArray(payload.documents)
  ) {
    throw new Error("โครงสร้างไฟล์ JSON ไม่ถูกต้อง (ต้องมี fiscal_years, categories และ documents)");
  }
  if (payload.fiscal_years.length === 0 || payload.categories.length === 0) {
    throw new Error("ไฟล์สำรองต้องมีอย่างน้อย 1 ปีงบประมาณ และ 1 หมวดหมู่");
  }

  const db = getDb();
  const now = new Date().toISOString();

  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM documents").run();
    db.prepare("DELETE FROM categories").run();
    db.prepare("DELETE FROM fiscal_years").run();

    const insertYear = db.prepare(
      "INSERT INTO fiscal_years (year, created_at) VALUES (?, ?)"
    );
    const validYears = new Set<number>();
    for (const fy of payload.fiscal_years) {
      const yr = Number(fy.year);
      if (Number.isInteger(yr) && yr >= 2400 && yr <= 2999 && !validYears.has(yr)) {
        insertYear.run(yr, fy.created_at || now);
        validYears.add(yr);
      }
    }

    const insertCat = db.prepare(
      `INSERT INTO categories (id, name, color, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const validCategories = new Set<string>();
    payload.categories.forEach((c, idx) => {
      if (c.id && c.name && !validCategories.has(c.id)) {
        insertCat.run(
          String(c.id),
          String(c.name),
          /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : "#0284c7",
          Number(c.sort_order ?? idx + 1),
          c.created_at || now,
          c.updated_at || now
        );
        validCategories.add(String(c.id));
      }
    });

    const insertDoc = db.prepare(`
      INSERT INTO documents (
        id, title, fiscal_year, category_id, status, department, report_date,
        description, file_url, file_name, file_type, file_size, external_url,
        cover_type, cover_preset, cover_image_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let docsInserted = 0;
    for (const d of payload.documents) {
      const yr = Number(d.fiscal_year);
      if (!validYears.has(yr) || !validCategories.has(String(d.category_id))) {
        continue;
      }
      const status: DocumentStatus =
        d.status === "completed" || d.status === "in_progress" || d.status === "draft"
          ? d.status
          : "completed";
      insertDoc.run(
        String(d.id || `doc-${crypto.randomUUID().slice(0, 12)}`),
        String(d.title || "เอกสารไม่มีชื่อ"),
        yr,
        String(d.category_id),
        status,
        String(d.department || ""),
        String(d.report_date || ""),
        String(d.description || ""),
        String(d.file_url || ""),
        String(d.file_name || ""),
        String(d.file_type || ""),
        Number(d.file_size || 0),
        String(d.external_url || ""),
        d.cover_type === "custom" ? "custom" : "preset",
        String(d.cover_preset || "steel-navy"),
        String(d.cover_image_url || ""),
        d.created_at || now,
        d.updated_at || now
      );
      docsInserted++;
    }

    db.exec("COMMIT");
    return {
      yearsCount: validYears.size,
      categoriesCount: validCategories.size,
      documentsCount: docsInserted,
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
