import type { DocumentStatus } from "@/types";

export interface CoverTheme {
  id: string;
  name: string;
  background: string;
  accent: string;
  textColor: string;
  badgeBg: string;
  pattern: "grid" | "diagonal" | "rings" | "bars" | "chevron" | "dots";
}

export const COVER_THEMES: CoverTheme[] = [
  {
    id: "steel-navy",
    name: "กรมท่าเหล็กอุตสาหกรรม",
    background: "linear-gradient(155deg, #0f172a 0%, #1e3a5f 55%, #0c4a6e 100%)",
    accent: "#38bdf8",
    textColor: "#f8fafc",
    badgeBg: "rgba(56, 189, 248, 0.22)",
    pattern: "grid",
  },
  {
    id: "emerald-ledger",
    name: "เขียวมรกตการคลัง",
    background: "linear-gradient(155deg, #052e16 0%, #065f46 58%, #0f766e 100%)",
    accent: "#34d399",
    textColor: "#f0fdf4",
    badgeBg: "rgba(52, 211, 153, 0.22)",
    pattern: "bars",
  },
  {
    id: "amber-executive",
    name: "ทองอำพันยุทธศาสตร์",
    background: "linear-gradient(155deg, #451a03 0%, #92400e 55%, #b45309 100%)",
    accent: "#fbbf24",
    textColor: "#fffbeb",
    badgeBg: "rgba(251, 191, 36, 0.22)",
    pattern: "diagonal",
  },
  {
    id: "crimson-kpi",
    name: "แดงโกเมนผลสัมฤทธิ์",
    background: "linear-gradient(155deg, #4c0519 0%, #9f1239 55%, #be123c 100%)",
    accent: "#fda4af",
    textColor: "#fff1f2",
    badgeBg: "rgba(253, 164, 175, 0.22)",
    pattern: "chevron",
  },
  {
    id: "teal-research",
    name: "เขียวน้ำทะเลวิชาการ",
    background: "linear-gradient(155deg, #042f2e 0%, #115e59 55%, #0e7490 100%)",
    accent: "#2dd4bf",
    textColor: "#f0fdfa",
    badgeBg: "rgba(45, 212, 191, 0.22)",
    pattern: "rings",
  },
  {
    id: "slate-minimal",
    name: "แกรไฟต์โมเดิร์น",
    background: "linear-gradient(155deg, #18181b 0%, #334155 55%, #475569 100%)",
    accent: "#cbd5e1",
    textColor: "#f8fafc",
    badgeBg: "rgba(203, 213, 225, 0.2)",
    pattern: "dots",
  },
  {
    id: "cobalt-blueprint",
    name: "น้ำเงินพิมพ์เขียว",
    background: "linear-gradient(155deg, #172554 0%, #1d4ed8 58%, #0284c7 100%)",
    accent: "#93c5fd",
    textColor: "#eff6ff",
    badgeBg: "rgba(147, 197, 253, 0.22)",
    pattern: "grid",
  },
  {
    id: "bronze-archive",
    name: "บรอนซ์จดหมายเหตุ",
    background: "linear-gradient(155deg, #292524 0%, #57534e 55%, #78716c 100%)",
    accent: "#f59e0b",
    textColor: "#fafaf9",
    badgeBg: "rgba(245, 158, 11, 0.22)",
    pattern: "diagonal",
  },
];

export function getCoverTheme(presetId?: string): CoverTheme {
  return COVER_THEMES.find((theme) => theme.id === presetId) ?? COVER_THEMES[0];
}

export const STATUS_CONFIG: Record<
  DocumentStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  completed: {
    label: "เสร็จสมบูรณ์",
    bg: "#ecfdf5",
    text: "#047857",
    dot: "#10b981",
    border: "#a7f3d0",
  },
  in_progress: {
    label: "กำลังดำเนินการ",
    bg: "#fffbeb",
    text: "#b45309",
    dot: "#f59e0b",
    border: "#fde68a",
  },
  draft: {
    label: "ฉบับร่าง",
    bg: "#f1f5f9",
    text: "#475569",
    dot: "#64748b",
    border: "#cbd5e1",
  },
};

export const CATEGORY_COLOR_SWATCHES = [
  "#0284c7",
  "#059669",
  "#d97706",
  "#e11d48",
  "#0d9488",
  "#2563eb",
  "#dc2626",
  "#65a30d",
  "#0891b2",
  "#ea580c",
  "#475569",
  "#b45309",
];

const THAI_MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

export function formatThaiDate(dateStr?: string): string {
  if (!dateStr) return "-";
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const beYear = year < 2400 ? year + 543 : year;
  if (monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${day} ${THAI_MONTHS[monthIdx]} ${beYear}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
