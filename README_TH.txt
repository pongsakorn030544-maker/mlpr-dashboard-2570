MLPR DASHBOARD 2570 — คู่มือเริ่มต้น
====================================

ไฟล์ในชุดนี้
- index.html / styles.css / app.js : เว็บไซต์
- config.example.js : ตัวอย่างค่าการเชื่อมต่อ Supabase
- supabase.sql : โครงสร้างฐานข้อมูลและสิทธิ์การใช้งาน

ภาพรวมสิทธิ์
- พนักงานเข้าใช้ลิงก์เดียว ไม่ต้องล็อกอิน และเลือกชื่อพนักงานก่อนลงยอด
- ทุกคนที่เปิดเว็บเห็นรายการที่บันทึกแล้ว
- Admin ต้องล็อกอิน และเป็นผู้เดียวที่มีสิทธิ์ลบรายการ/จัดการวันหยุด
- ข้อจำกัด: เมื่อพนักงานไม่ล็อกอิน ระบบยืนยันไม่ได้ว่าเจ้าของชื่อเป็นผู้บันทึกจริง

ขั้นตอนเตรียมระบบ
1) สร้างบัญชี Supabase ที่ https://supabase.com แล้วสร้าง Project ใหม่
2) ไปที่ SQL Editor > New query แล้วนำเนื้อหาไฟล์ supabase.sql ไปรัน
3) ไปที่ Authentication > Users แล้วสร้างผู้ใช้ Admin ด้วยอีเมล/รหัสผ่านของคุณ
4) ใน SQL Editor รันคำสั่งนี้ โดยแทนอีเมลให้ตรงกับผู้ใช้ Admin:
   update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb where email = 'อีเมลแอดมิน';
5) ไปที่ Project Settings > API แล้วคัดลอก Project URL และ anon/public key
6) ทำสำเนา config.example.js ตั้งชื่อ config.js แล้วใส่ URL และ anon key ลงไป
   (ห้ามใส่ service_role key ในเว็บไซต์เด็ดขาด)
7) อัปโหลดโฟลเดอร์นี้ไปยัง GitHub repository แล้วนำ repository มา Import ใน Vercel
8) เมื่อ Deploy เสร็จ Vercel จะแสดง URL .vercel.app ให้แชร์กับพนักงานได้

หมายเหตุ
- วันอาทิตย์และวันจันทร์ถือเป็นวันหยุดเริ่มต้นในหน้าปฏิทินปี 2570
- Admin สามารถสลับสถานะวันหยุด/วันทำงานได้ ระบบจะเก็บเฉพาะวันที่ปรับในตาราง holidays
- ชุดนี้เป็นไฟล์ต้นแบบพร้อมโครงสร้างฐานข้อมูล ยังต้องตั้งค่า Supabase และ Deploy ก่อนใช้งานจริง
