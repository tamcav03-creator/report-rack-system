"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Share2,
  Tags,
} from "lucide-react";
import type { CategoryItem, DocumentItem, FiscalYearItem } from "@/types";

interface DashboardViewProps {
  years: FiscalYearItem[];
  categories: CategoryItem[];
  documents: DocumentItem[];
  onJumpToRackYear: (year: number | "all") => void;
  onShareSummary: (year: number | "all") => void;
}

export function DashboardView({
  years,
  categories,
  documents,
  onJumpToRackYear,
  onShareSummary,
}: DashboardViewProps) {
  const totalDocs = documents.length;
  const completedDocs = useMemo(
    () => documents.filter((d) => d.status === "completed").length,
    [documents]
  );
  const completedRate =
    totalDocs > 0 ? Math.round((completedDocs / totalDocs) * 100) : 0;

  const activeYearsCount = useMemo(() => {
    const yearSet = new Set(documents.map((d) => d.fiscal_year));
    return yearSet.size;
  }, [documents]);

  // Yearly comparison data sorted ascending for bar chart
  const yearlyChartData = useMemo(() => {
    const sorted = [...years].sort((a, b) => a.year - b.year);
    return sorted.map((fy) => {
      const docsInYear = documents.filter((d) => d.fiscal_year === fy.year);
      const completed = docsInYear.filter((d) => d.status === "completed").length;
      const inProgress = docsInYear.filter(
        (d) => d.status === "in_progress"
      ).length;
      const draft = docsInYear.filter((d) => d.status === "draft").length;
      return {
        year: fy.year,
        label: `พ.ศ. ${fy.year}`,
        completed,
        in_progress: inProgress,
        draft,
        total: docsInYear.length,
      };
    });
  }, [years, documents]);

  // Table rows sorted descending (latest fiscal year first)
  const yearlyTableRows = useMemo(
    () => [...yearlyChartData].sort((a, b) => b.year - a.year),
    [yearlyChartData]
  );

  // Donut chart data synced directly with live category colors
  const categoryChartData = useMemo(() => {
    return categories
      .map((cat) => {
        const count = documents.filter((d) => d.category_id === cat.id).length;
        return {
          id: cat.id,
          name: cat.name,
          color: cat.color,
          value: count,
          percent: totalDocs > 0 ? Math.round((count / totalDocs) * 100) : 0,
        };
      })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [categories, documents, totalDocs]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl px-5 sm:px-6 py-5 shadow-md border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-sky-400 font-heading font-semibold">
            ANALYTICS & SUMMARY DASHBOARD
          </p>
          <h2 className="text-xl sm:text-2xl font-heading font-bold mt-0.5">
            แดชบอร์ดสรุปผลรายงานประจำปีงบประมาณ
          </h2>
          <p className="text-xs sm:text-sm font-body text-slate-300 mt-1">
            ภาพรวมสถิติเอกสารทุกปีงบประมาณ เปรียบเทียบรายปี และสัดส่วนตามหมวดหมู่แบบเรียลไทม์
          </p>
        </div>

        <button
          type="button"
          onClick={() => onShareSummary("all")}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-heading font-bold text-sm shadow-sm transition cursor-pointer shrink-0"
        >
          <Share2 className="w-4 h-4" />
          แชร์สรุปภาพรวมทุกปี
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-heading font-semibold text-slate-500">
              รายงานทั้งหมดในระบบ
            </p>
            <p className="text-3xl font-heading font-bold text-slate-900 mt-2">
              {totalDocs}
            </p>
            <p className="text-xs font-body text-slate-500 mt-1">
              จัดเก็บบนชั้นวางทุกปีงบประมาณ
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 border border-sky-100 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-heading font-semibold text-slate-500">
              รายงานเสร็จสมบูรณ์
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <p className="text-3xl font-heading font-bold text-emerald-700">
                {completedDocs}
              </p>
              <span className="text-xs font-heading font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {completedRate}%
              </span>
            </div>
            <p className="text-xs font-body text-slate-500 mt-1">
              พร้อมเผยแพร่และดาวน์โหลด
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-heading font-semibold text-slate-500">
              ปีงบประมาณที่มีข้อมูล
            </p>
            <p className="text-3xl font-heading font-bold text-slate-900 mt-2">
              {activeYearsCount}
              <span className="text-sm font-normal text-slate-400 ml-1">
                / {years.length} ปี
              </span>
            </p>
            <p className="text-xs font-body text-slate-500 mt-1">
              ปีงบประมาณที่เปิดใช้งาน
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center">
            <CalendarRange className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-heading font-semibold text-slate-500">
              จำนวนหมวดหมู่เอกสาร
            </p>
            <p className="text-3xl font-heading font-bold text-slate-900 mt-2">
              {categories.length}
            </p>
            <p className="text-xs font-body text-slate-500 mt-1">
              ซิงก์สีอัตโนมัติทุกหน้าจอ
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center">
            <Tags className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Grid: Yearly Bar Chart + Category Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="mb-4">
            <h3 className="font-heading font-bold text-base text-slate-900">
              เปรียบเทียบจำนวนรายงานในแต่ละปีงบประมาณ
            </h3>
            <p className="text-xs font-body text-slate-500 mt-0.5">
              แยกตามสถานะการดำเนินงาน (เสร็จสมบูรณ์ / กำลังดำเนินการ / ฉบับร่าง)
            </p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={yearlyChartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: "#334155" }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "#cbd5e1",
                    fontSize: 13,
                    fontFamily: "var(--font-ibm-plex-thai)",
                  }}
                />
                <Legend
                  wrapperStyle={{
                    fontSize: 12,
                    fontFamily: "var(--font-ibm-plex-thai)",
                    paddingTop: 8,
                  }}
                />
                <Bar
                  dataKey="completed"
                  name="เสร็จสมบูรณ์"
                  stackId="a"
                  fill="#059669"
                  radius={[0, 0, 4, 4]}
                  maxBarSize={48}
                />
                <Bar
                  dataKey="in_progress"
                  name="กำลังดำเนินการ"
                  stackId="a"
                  fill="#d97706"
                  maxBarSize={48}
                />
                <Bar
                  dataKey="draft"
                  name="ฉบับร่าง"
                  stackId="a"
                  fill="#64748b"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart (Auto-Synced Category Colors) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="mb-3">
            <h3 className="font-heading font-bold text-base text-slate-900">
              สัดส่วนรายงานตามหมวดหมู่
            </h3>
            <p className="text-xs font-body text-slate-500 mt-0.5">
              สีบนกราฟตรงกับสีประจำหมวดหมู่ที่ตั้งค่าไว้โดยอัตโนมัติ
            </p>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 font-body py-12">
              ยังไม่มีข้อมูลเอกสารสำหรับแสดงกราฟ
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-3">
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {categoryChartData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={entry.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value} รายการ`, "จำนวน"]}
                      contentStyle={{
                        borderRadius: 12,
                        borderColor: "#cbd5e1",
                        fontSize: 13,
                        fontFamily: "var(--font-ibm-plex-thai)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Synced Color Legend */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                {categoryChartData.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-body text-slate-700 truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-heading font-semibold text-slate-900 shrink-0">
                      {item.value} เล่ม ({item.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fiscal Year Summary Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-heading font-bold text-base text-slate-900">
              ตารางสรุปรายปีงบประมาณ
            </h3>
            <p className="text-xs font-body text-slate-500">
              กด &ldquo;เปิดดูชั้นวาง&rdquo; เพื่อข้ามไปยังชั้นวางเหล็กของปีงบประมาณนั้นทันที หรือกด &ldquo;แชร์สรุป&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpToRackYear("all")}
            className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-sky-700 hover:text-sky-900 cursor-pointer self-start sm:self-auto"
          >
            ดูชั้นวางทุกปีงบประมาณ
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-heading font-bold text-slate-600 uppercase">
                <th className="py-3 px-5">ปีงบประมาณ</th>
                <th className="py-3 px-4 text-center">รวมทั้งหมด</th>
                <th className="py-3 px-4 text-center">เสร็จสมบูรณ์</th>
                <th className="py-3 px-4 text-center">กำลังดำเนินการ</th>
                <th className="py-3 px-4 text-center">ฉบับร่าง</th>
                <th className="py-3 px-5 text-right">การดำเนินการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-body">
              {yearlyTableRows.map((row) => (
                <tr key={row.year} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-5 font-heading font-bold text-slate-900">
                    ปีงบประมาณ พ.ศ. {row.year}
                  </td>
                  <td className="py-3.5 px-4 text-center font-heading font-bold text-slate-900">
                    {row.total}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center min-w-[2.2rem] px-2 py-0.5 rounded-full text-xs font-heading font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {row.completed}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center min-w-[2.2rem] px-2 py-0.5 rounded-full text-xs font-heading font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      {row.in_progress}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center min-w-[2.2rem] px-2 py-0.5 rounded-full text-xs font-heading font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                      {row.draft}
                    </span>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToRackYear(row.year)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold text-white bg-slate-900 hover:bg-sky-700 transition cursor-pointer"
                      >
                        เปิดดูชั้นวาง
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onShareSummary(row.year)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 transition cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        แชร์สรุป
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
