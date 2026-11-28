# Panduan Deploy 1 Project (Frontend + Backend Disatukan) ke Supabase & Vercel

Seluruh website (React + Vite) dan backend API (FastAPI) sudah disatukan sehingga cukup **1 project Vercel** dan **1 domain saja**:
- Website: `https://<domain-kamu>.vercel.app/`
- Backend API: `https://<domain-kamu>.vercel.app/api/...`
- Swagger API Docs: `https://<domain-kamu>.vercel.app/api/docs`

---

## Tahap 1 — Buat Database PostgreSQL Baru di Supabase

1. Login ke [https://supabase.com](https://supabase.com) → klik **New Project**.
2. Isi nama project baru (misal: `pemetaan-peminatan-web`), pilih Region **Southeast Asia (Singapore)**, buat password database yang kuat (gunakan huruf & angka saja, hindari `@`, `#`, `/`, `%`).
3. Setelah status project **Active**, klik tombol **Connect** di bagian atas dashboard Supabase:
   - Pilih tab **Connection String** → **Type: URI** → **Method: Transaction pooler** (Port **`6543`**, wajib untuk Vercel).
   - Salin URL-nya, ganti `[YOUR-PASSWORD]` dengan password database Anda, dan tambahkan `?sslmode=require` di akhir:
     ```text
     postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require
     ```

---

## Tahap 2 — Push Perubahan ke GitHub

```powershell
cd "D:\KERJA PRAKTEK\PROJECT KP 3.0"
git add .
git commit -m "Configure unified Vercel deployment (Frontend + Backend)"
git push origin main
```

---

## Tahap 3 — Deploy 1 Project ke Vercel

1. Login ke [https://vercel.com](https://vercel.com) → klik **Add New... → Project**.
2. Pilih repository **`Smanway2026`** → klik **Import**.
3. Pada halaman *Configure Project*:
   - **Root Directory**: biarkan default (**`./` / root repository**, JANGAN diubah ke subfolder!).
   - **Framework Preset**: pilih **Other** *(Vercel otomatis membaca `vercel.json` di root untuk build Vite + Python `api/index.py`)*.
4. Buka bagian **Environment Variables** dan tambahkan **6 variabel** berikut *(tidak perlu mengatur `VITE_API_BASE_URL` maupun `CORS_ORIGINS` karena frontend & backend sudah satu domain!)*:

| Name | Value |
| :--- | :--- |
| `DATABASE_URL` | URL Supabase Transaction Pooler dari Tahap 1 |
| `JWT_SECRET` | String acak panjang minimal 32 karakter (misal: `Sman1WanayasaProdSecret2026Aman987654`) |
| `JWT_EXPIRE_HOURS` | `168` |
| `DEFAULT_TAHUN_AJARAN` | `2026/2027` |
| `DEFAULT_ADMIN_USERNAME` | Username admin (misal: `admin`) |
| `DEFAULT_ADMIN_PASSWORD` | Password admin yang kuat (jangan pakai `admin123`) |

5. Klik **Deploy** dan tunggu ±1–2 menit sampai selesai!

---

## Tahap 4 — Verifikasi Hasil Deploy

Misal domain dari Vercel adalah `https://smanway2026.vercel.app`:

1. **Cek API & Koneksi Supabase**:
   - Buka `https://smanway2026.vercel.app/api/health` → tampil `{"status":"ok"}`.
   - Buka `https://smanway2026.vercel.app/api/tahun-ajaran/aktif` → tampil `{"id_tahun_ajaran":1,"nama_tahun_ajaran":"2026/2027","is_active":true}`.
2. **Cek Website**:
   - Buka `https://smanway2026.vercel.app/` → badge **Tahun Ajaran Aktif: 2026/2027** muncul di halaman Login.
   - Login sebagai Admin → atur kuota kelas → daftar siswa → jalankan SPK → unduh Excel → uji buat Tahun Ajaran baru!

---

## Menjalankan Secara Lokal (Development)

Tetap sama mudahnya (berkat Vite proxy `/api` → `http://127.0.0.1:8000`):

**Terminal 1 — Backend:**
```powershell
cd "WEB\backend-web-api"
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```powershell
cd "WEB\web-pemetaan-peminatan"
npm run dev
```

Buka `http://localhost:5173`.
