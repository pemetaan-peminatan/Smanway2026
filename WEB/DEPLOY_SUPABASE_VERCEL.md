# Panduan Deploy Website + Backend ke Supabase & Vercel

Panduan lengkap untuk menghosting **Website Pemetaan Peminatan SMAN 1 Wanayasa** (`WEB/`) secara terpisah dari proyek Android (`ANDROID/`).

---

## Tahap 1 — Buat Database Baru di Supabase

1. Login ke [https://supabase.com](https://supabase.com) → klik **New Project**.
2. Isi nama project baru (misal: `pemetaan-peminatan-web`), pilih Region **Southeast Asia (Singapore)**, buat password database yang kuat (simpan baik-baik — hindari karakter `@`, `#`, `/` di password agar tidak perlu URL-encoding).
3. Setelah project selesai dibuat, buka menu **Connect** (tombol di bagian atas dashboard Supabase) → pilih tab **Connection String** → pilih mode **Transaction pooler** (Port `6543`, IPv4 compatible — wajib untuk Vercel).
4. Salin URL-nya dan ganti `[YOUR-PASSWORD]` dengan password database Anda, lalu pastikan berakhiran `?sslmode=require`:
   ```text
   postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require
   ```
   *(Tidak perlu membuat tabel manual — backend FastAPI otomatis membuat seluruh tabel, 6 master peminatan, Tahun Ajaran awal, dan akun Admin saat pertama kali diakses).*

---

## Tahap 2 — Push ke GitHub

Pastikan file sensitif lokal **tidak** ikut ter-upload (sudah diatur otomatis di `.gitignore`):
- `WEB/backend-web-api/.env`
- `WEB/backend-web-api/pemetaan_web.db`
- `WEB/backend-web-api/.venv/`
- `WEB/web-pemetaan-peminatan/node_modules/`

Push seluruh folder proyek ke repository GitHub Anda.

---

## Tahap 3 — Deploy Backend (`WEB/backend-web-api`) ke Vercel

1. Login ke [https://vercel.com](https://vercel.com) → klik **Add New... → Project** → pilih repository GitHub Anda.
2. Pada pengaturan project:
   - **Project Name**: misal `pemetaan-web-api`
   - **Root Directory**: klik *Edit* → pilih **`WEB/backend-web-api`**
3. Buka bagian **Environment Variables** dan tambahkan semua variabel berikut:

| Name | Value |
| :--- | :--- |
| `DATABASE_URL` | Connection string Supabase Transaction Pooler dari Tahap 1 |
| `JWT_SECRET` | String acak panjang minimal 32 karakter (misal: `sman1-wanayasa-prod-9f8e7d6c5b4a3210xYz`) |
| `JWT_EXPIRE_HOURS` | `168` |
| `DEFAULT_TAHUN_AJARAN` | `2026/2027` |
| `DEFAULT_ADMIN_USERNAME` | Username admin (misal: `admin`) |
| `DEFAULT_ADMIN_PASSWORD` | Password admin yang kuat (jangan pakai `admin123`) |
| `CORS_ORIGINS` | `*` *(sementara; nanti ganti ke domain frontend di Tahap 5)* |

4. Klik **Deploy**.
5. Setelah selesai, catat domain backend (misal `https://pemetaan-web-api.vercel.app`) dan uji di browser:
   - Buka `https://pemetaan-web-api.vercel.app/health` → harus tampil `{"status":"ok"}`.
   - Buka `https://pemetaan-web-api.vercel.app/tahun-ajaran/aktif` → harus tampil Tahun Ajaran `2026/2027` (ini menandakan koneksi ke Supabase + auto-seeding sudah berhasil!).

---

## Tahap 4 — Deploy Frontend (`WEB/web-pemetaan-peminatan`) ke Vercel

1. Di dashboard Vercel, klik **Add New... → Project** → pilih repository GitHub **yang sama**.
2. Pada pengaturan project:
   - **Project Name**: misal `pemetaan-peminatan-sman1wanayasa`
   - **Framework Preset**: `Vite`
   - **Root Directory**: klik *Edit* → pilih **`WEB/web-pemetaan-peminatan`**
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Buka bagian **Environment Variables** dan tambahkan:

| Name | Value |
| :--- | :--- |
| `VITE_API_BASE_URL` | `https://pemetaan-web-api.vercel.app` *(ganti sesuai domain backend dari Tahap 3, tanpa `/` di akhir)* |

4. Klik **Deploy**.

---

## Tahap 5 — Kunci CORS & Uji Produksi

1. Salin URL frontend yang baru jadi (misal `https://pemetaan-peminatan-sman1wanayasa.vercel.app`).
2. Kembali ke project **Backend** di Vercel → **Settings → Environment Variables** → ubah `CORS_ORIGINS` dari `*` menjadi:
   ```text
   https://pemetaan-peminatan-sman1wanayasa.vercel.app
   ```
3. Masuk ke tab **Deployments** di project Backend → klik menu titik tiga (`...`) pada deployment terakhir → **Redeploy** agar perubahan `CORS_ORIGINS` aktif.
4. Buka website frontend Anda dan lakukan pengecekan:
   - Badge **Tahun Ajaran Aktif: 2026/2027** muncul di halaman Login.
   - Login sebagai Admin berhasil dan masuk ke Dashboard SPK.
   - Uji atur kuota kelas, daftar 1 akun siswa, eksekusi SPK, unduh laporan Excel (`.xlsx`), dan buat Tahun Ajaran baru untuk mengecek arsip histori.
