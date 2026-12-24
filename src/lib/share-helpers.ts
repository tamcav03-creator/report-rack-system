import type { CategoryItem, DocumentItem } from "@/types";
import { formatThaiDate, STATUS_CONFIG } from "./cover-themes";

export function getDocumentShareUrl(doc: DocumentItem, origin: string): string {
  if (doc.external_url && /^https?:\/\//i.test(doc.external_url)) {
    return doc.external_url;
  }
  return `${origin}/share/${doc.id}`;
}

export function buildDocumentShareText(doc: DocumentItem, shareUrl: string): string {
  const statusLabel = STATUS_CONFIG[doc.status]?.label ?? doc.status;
  const lines = [
    `📘 รายงานประจำปีงบประมาณ พ.ศ. ${doc.fiscal_year}`,
    `เรื่อง: ${doc.title}`,
    `หมวดหมู่: ${doc.category_name}`,
    `สถานะ: ${statusLabel}`,
  ];
  if (doc.department) {
    lines.push(`หน่วยงาน: ${doc.department}`);
  }
  if (doc.report_date) {
    lines.push(`วันที่เอกสาร: ${formatThaiDate(doc.report_date)}`);
  }
  if (doc.description) {
    const shortDesc =
      doc.description.length > 160 ? `${doc.description.slice(0, 157)}...` : doc.description;
    lines.push(`สรุปย่อ: ${shortDesc}`);
  }
  lines.push(`🔗 เปิดดูเอกสาร: ${shareUrl}`);
  return lines.join("\n");
}

export function buildDashboardShareText(
  documents: DocumentItem[],
  categories: CategoryItem[],
  targetYear: number | "all",
  origin: string
): string {
  const filtered =
    targetYear === "all"
      ? documents
      : documents.filter((d) => d.fiscal_year === targetYear);

  const completed = filtered.filter((d) => d.status === "completed").length;
  const inProgress = filtered.filter((d) => d.status === "in_progress").length;
  const draft = filtered.filter((d) => d.status === "draft").length;

  const header =
    targetYear === "all"
      ? "📊 สรุปภาพรวมระบบจัดเก็บเอกสารและรายงาน (ทุกปีงบประมาณ)"
      : `📊 สรุปรายงานประจำปีงบประมาณ พ.ศ. ${targetYear}`;

  const lines = [
    header,
    `• เอกสารทั้งหมด: ${filtered.length} รายการ`,
    `• เสร็จสมบูรณ์: ${completed} | กำลังดำเนินการ: ${inProgress} | ฉบับร่าง: ${draft}`,
  ];

  const catCounts = categories
    .map((c) => ({
      name: c.name,
      count: filtered.filter((d) => d.category_id === c.id).length,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  if (catCounts.length > 0) {
    lines.push("สัดส่วนตามหมวดหมู่:");
    catCounts.forEach((item) => {
      lines.push(`  - ${item.name}: ${item.count} รายการ`);
    });
  }

  const targetLink =
    targetYear === "all" ? `${origin}/?view=dashboard` : `${origin}/?year=${targetYear}`;
  lines.push(`🔗 เปิดดูชั้นวางเอกสาร: ${targetLink}`);
  return lines.join("\n");
}

export function getSharePlatformUrls(message: string, url: string, subject: string) {
  const encodedMsg = encodeURIComponent(message);
  const encodedUrl = encodeURIComponent(url);
  const encodedSubject = encodeURIComponent(subject);

  return {
    line: `https://line.me/R/msg/text/?${encodedMsg}`,
    messenger: `https://www.messenger.com/t/`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedMsg}`,
    whatsapp: `https://wa.me/?text=${encodedMsg}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedMsg}`,
    email: `mailto:?subject=${encodedSubject}&body=${encodedMsg}`,
  };
}
