import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai, Sarabun } from "next/font/google";
import "./globals.css";

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-thai",
  display: "swap",
});

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ระบบจัดเก็บเอกสารและรายงานประจำปีงบประมาณ | Report Rack & Dashboard",
  description:
    "ระบบจัดเก็บเอกสารและรายงานประจำปีงบประมาณในรูปแบบชั้นวางเหล็กสมัยใหม่ 3 มิติ พร้อมแดชบอร์ดวิเคราะห์สถิติและระบบแชร์เอกสารครบวงจร",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${ibmPlexSansThai.variable} ${sarabun.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#eef2f6] text-slate-900">
        {children}
      </body>
    </html>
  );
}
