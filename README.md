# ระบบจัดเก็บเอกสารและรายงานประจำปีงบประมาณ (Report Rack & Dashboard System)

เว็บแอปพลิเคชัน Full-Stack ภาษาไทย 100% สำหรับจัดเก็บเอกสารและรายงานประจำปีงบประมาณในรูปแบบ **ชั้นวางเหล็กสมัยใหม่ 3 มิติ (Modern Steel Shelving Rack)** พร้อม **แดชบอร์ดสรุปผล (Dashboard Analytics)** และระบบแชร์ภายนอกครบวงจร

## ฟีเจอร์หลัก
- **ชั้นวางเหล็ก 3 มิติ (3-Tier Steel Rack View):** โครงสร้างเหล็กพ่นสีด้าน, รูสลักเสาเหล็ก, แผ่นหลังเหล็กเจาะรู, ไฟเส้น LED ซ่อนใต้ขอบชั้น, ปกเอกสาร 3 มิติพร้อมสันกระดาษสีขาวด้านขวา และแถบเปลี่ยนหน้าดิจิทัล (`< ก่อนหน้า | 1 / X | ถัดไป >`)
- **จัดการปีงบประมาณ พ.ศ.:** Dropdown เลือกปี (`2568`, `2569`, `2570`, `ทั้งหมด`), เพิ่มปี พ.ศ. 4 หลักพร้อมตรวจสอบซ้ำ และป้องกันการลบปีที่มีเอกสารผูกอยู่
- **จัดการหมวดหมู่ (Auto-Sync & Safe Delete):** เพิ่ม/แก้ไขชื่อ/เปลี่ยนสีหมวดหมู่แล้วอัปเดตบนชั้นวางและกราฟโดนัททันที พร้อมย้ายเอกสารอัตโนมัติเมื่อลบหมวดหมู่
- **อัปโหลดไฟล์เอกสารจริงและรูปหน้าปก:** รองรับ PDF, DOCX, XLSX, PPTX, CSV, TXT, ลิงก์ภายนอก, ธีมปกสำเร็จรูป 8 แบบ และย่อขนาดรูปหน้าปกอัตโนมัติก่อนอัปโหลด
- **แดชบอร์ดสรุปผล:** KPI Cards, กราฟแท่งเปรียบเทียบรายปี, กราฟโดนัทสัดส่วนหมวดหมู่สีตรงกัน และตารางสรุปพร้อมปุ่มข้ามไปยังชั้นวางปีนั้น
- **ระบบแชร์ภายนอก & สำรองข้อมูล:** LINE, Facebook Messenger, Facebook, WhatsApp, Telegram, Email, Web Share API, การ์ดสรุปรายงาน `.PNG`, QR Code และ Export / Import JSON

## การ Deploy ขึ้น Vercel พร้อมเชื่อมต่อ Supabase
1. นำโค้ด SQL ในไฟล์ [`supabase/schema.sql`](./supabase/schema.sql) ไปวางและกด **Run** ในหน้า **SQL Editor** ของ Supabase
2. Import Repository นี้ใน [Vercel](https://vercel.com/new)
3. ตั้งค่า **Environment Variables** ในหน้า Deploy ของ Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL ของ Supabase (เช่น `https://<project-ref>.supabase.co`)
   - `SUPABASE_ANON_KEY` = Publishable key หรือ `anon` `public` key จากหน้า **Project Settings → API Keys**
4. กด **Deploy** เพื่อรับลิงก์เว็บไซต์ออนไลน์ทันที

## การรันบนเครื่อง (Local Development)
```bash
npm install
npm run dev
```
*(หากยังไม่ได้ตั้งค่า `SUPABASE_ANON_KEY` ใน `.env.local` ระบบจะใช้ SQLite + Local Storage อัตโนมัติ)*
