# Sistem Pemetaan Peminatan Siswa — SMAN 1 Wanayasa

Aplikasi web resmi **Sistem Pendukung Keputusan (SPK) Pemetaan Peminatan Siswa** untuk **SMAN 1 Wanayasa, Kabupaten Purwakarta**. Aplikasi ini membantu sekolah mengelola pendaftaran siswa, pengisian biodata & nilai akademik, pemilihan peminatan 2 prioritas (**Pilihan 1** dan **Pilihan 2**), pemeringkatan otomatis menggunakan metode **Simple Additive Weighting (SAW)**, distribusi kelas berbasis kuota, ekspor laporan Excel multi-sheet, serta pengarsipan histori lintas tahun ajaran.

---

## Fitur Utama

### Portal Siswa
- **Registrasi & Login dengan NISN** dilengkapi konfirmasi password, panduan 3 langkah, dan penanganan sesi kedaluwarsa otomatis.
- **Tahapan Pemetaan (Progress Tracker)** di halaman Beranda yang memandu siswa langkah demi langkah (Biodata → Nilai & Pilihan 1–2 → Hasil Penempatan).
- **Form Data Pribadi & Keluarga** (identitas diri, asal sekolah, orang tua, dan wali opsional) yang dapat diperbarui selama tahun ajaran aktif.
- **Input Nilai Akademik & Peminatan Pilihan 1 & 2** dilengkapi **modal pratinjau konfirmasi** sebelum data dikunci otomatis untuk menjaga integritas SPK.
- **Panduan Penggunaan Interaktif** langsung di dalam aplikasi (tombol *Panduan Penggunaan*).

### Portal Admin / Guru BK
- **Dashboard SPK & Checklist Alur Kerja 4 Langkah** dengan indikator kesiapan data, total akun siswa terdaftar, jumlah siswa yang sudah mengisi nilai, kapasitas kelas, dan sisa kuota.
- **Pengaturan Kuota & Kelas per Jurusan** dengan fitur *auto-prefill* kelas eksisting, klik kartu kelas untuk mengedit cepat, dan konfirmasi pengaman jika jurusan sudah memiliki siswa tertempatkan.
- **Eksekusi Penjurusan Global (SAW + Filter 2 Tahap)**:
  - Bobot skor: **Nilai Rapor (50%)**, **Literasi (25%)**, **Numerasi (25%)**.
  - Filter penjurusan: **Tahap 1** memprioritaskan **Pilihan 1**, dilanjutkan **Tahap 2** mengalokasikan sisa kuota untuk **Pilihan 2**.
- **Data Kelas, Filter Peminatan & Pencarian Siswa Global** (termasuk pencarian lintas histori tahun ajaran) serta daftar siswa tertolak/kuota penuh.
- **Buka Kunci Nilai & Reset Password Siswa** langsung dari jendela detail siswa jika ada siswa yang salah input atau lupa kata sandi.
- **Manajemen Multi Tahun Ajaran & Arsip Histori** — membuka tahun ajaran baru tanpa menghapus data tahun sebelumnya (opsional salin struktur kelas & kuota), serta mode Arsip *read-only*.
- **Ekspor Laporan Excel (`.xlsx`) Multi-Sheet** per tahun ajaran (*Data Mentah*, *Data Setelah Diolah*, *Sheet per Jurusan*, *Sheet per Kelas*, dan *Daftar Akun Siswa*).

---

## Dokumen Serah Terima

Seluruh panduan operasional dan dokumentasi teknis telah disiapkan di repositori ini:

1. **[PANDUAN_PENGGUNA_SEKOLAH.md](./PANDUAN_PENGGUNA_SEKOLAH.md)** — Buku panduan operasional bahasa sederhana untuk **Admin / Guru BK** dan **Siswa SMAN 1 Wanayasa**.
2. **[DOKUMENTASI_PENGEMBANG.md](./DOKUMENTASI_PENGEMBANG.md)** — Dokumentasi teknis lengkap untuk **tim pengembang / IT sekolah** (arsitektur, skema database, daftar lengkap REST API, algoritma SPK, keamanan, env vars, pengujian dummy, dan troubleshooting).
3. **[WEB/DEPLOY_SUPABASE_VERCEL.md](./WEB/DEPLOY_SUPABASE_VERCEL.md)** — Panduan langkah demi langkah deployment produksi menggunakan **Supabase PostgreSQL + Vercel (1 proyek)**.

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router v6, Lucide Icons |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic v2, OpenPyXL |
| **Database** | PostgreSQL (Supabase — Produksi) / SQLite (`pemetaan_web.db` — Lokal) |
| **Keamanan** | PBKDF2-SHA256 (120.000 iterasi) + JWT HS256 + Role-Based Access Control (Admin/Siswa) |
| **Hosting** | Vercel (Frontend SPA + Serverless Python API dalam 1 proyek via `vercel.json`) |

---

## Struktur Direktori Utama

```text
.
├── api/
│   └── index.py                      # Entrypoint Serverless Vercel (/api/* -> FastAPI)
├── WEB/
│   ├── backend-web-api/              # Source code Backend FastAPI
│   │   ├── main.py                   # Seluruh endpoint REST API & algoritma SPK SAW
│   │   ├── models.py                 # Definisi 5 tabel database SQLAlchemy
│   │   ├── schemas.py                # Validasi payload Pydantic
│   │   ├── database.py               # Koneksi SQLite / PostgreSQL (Supabase Pooler)
│   │   ├── security.py               # PBKDF2 hashing, JWT HS256, RBAC guard
│   │   ├── seed.py                   # Inisialisasi tahun ajaran, master peminatan & admin awal
│   │   ├── generate_dummy.py         # Generator & pembersih data siswa dummy untuk uji coba
│   │   └── .env.example              # Contoh konfigurasi environment backend
│   ├── web-pemetaan-peminatan/       # Source code Frontend React + Vite + TypeScript
│   │   ├── public/logosman1wanayasa.png
│   │   ├── src/
│   │   │   ├── components/           # Layout, Modal Detail Siswa, Panduan, ErrorBoundary, dll.
│   │   │   ├── context/              # AuthContext, TahunAjaranContext, ToastContext
│   │   │   ├── pages/                # Halaman Login, Register, Portal Siswa & Portal Admin
│   │   │   ├── services/api.ts       # Klien HTTP API & interceptor sesi 401
│   │   │   └── types/api.ts          # Kontrak tipe data TypeScript
│   │   └── .env.example              # Contoh konfigurasi environment frontend
│   └── DEPLOY_SUPABASE_VERCEL.md     # Panduan deploy Vercel + Supabase
├── vercel.json                       # Konfigurasi build SPA + Python API terpadu di Vercel
├── requirements.txt                  # Dependensi Python untuk Vercel Serverless
├── README.md                         # Ringkasan proyek (file ini)
├── PANDUAN_PENGGUNA_SEKOLAH.md       # Panduan pengguna untuk Guru/Admin & Siswa
└── DOKUMENTASI_PENGEMBANG.md         # Dokumentasi teknis untuk tim pengembang sekolah
```

---

## Menjalankan di Komputer Lokal (Development)

### Prasyarat
- **Python 3.10+** (disarankan Python 3.12)
- **Node.js 18+** & **npm**

### 1. Jalankan Backend API (`http://127.0.0.1:8000`)

```powershell
cd "WEB/backend-web-api"

# Buat virtual environment (cukup sekali)
python -m venv .venv

# Install dependensi
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Salin contoh environment (edit bila perlu)
Copy-Item .env.example .env

# Jalankan server lokal
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Dokumentasi interaktif Swagger API tersedia di: `http://127.0.0.1:8000/docs`.

### 2. Jalankan Frontend Web (`http://localhost:5173`)

Buka terminal baru:

```powershell
cd "WEB/web-pemetaan-peminatan"

# Install dependensi (cukup sekali)
npm install

# Salin contoh environment (default VITE_API_BASE_URL=/api sudah ter-proxy otomatis ke port 8000)
Copy-Item .env.example .env

# Jalankan dev server
npm run dev
```

> **Catatan:** Berkat konfigurasi proxy `/api` pada `vite.config.ts` dan middleware `StripApiPrefixMiddleware` di backend, nilai default `VITE_API_BASE_URL=/api` bekerja langsung baik untuk pengembangan lokal (`http://localhost:5173`) maupun saat deploy terpadu di Vercel.

---

## Catatan Keamanan Penting Sebelum Pemakaian Resmi

Sebelum aplikasi digunakan secara resmi oleh siswa SMAN 1 Wanayasa pada server produksi (Vercel + Supabase), pastikan pihak sekolah / tim IT telah melakukan langkah berikut:

1. **Ganti Password Admin Default**: Jangan gunakan password contoh (`admin123`) di produksi. Atur `DEFAULT_ADMIN_PASSWORD` dengan kata sandi kuat di Environment Variables Vercel sebelum inisialisasi awal, atau perbarui langsung hash password admin pada tabel `tb_users`.
2. **Gunakan `JWT_SECRET` Acak yang Panjang**: Pastikan `JWT_SECRET` di Vercel berupa string acak minimal 32 karakter dan tidak dibagikan ke publik.
3. **Bersihkan Data Uji Coba / Dummy**: Jika sebelumnya pernah menjalankan `generate_dummy.py`, jalankan perintah pembersihan (`--cleanup`) sebelum pendaftaran siswa asli dibuka.
4. **Jangan Pernah Commit File Rahasia**: File `.env` dan `pemetaan_web.db` sudah masuk `.gitignore` dan tidak boleh diunggah ke repositori publik.
