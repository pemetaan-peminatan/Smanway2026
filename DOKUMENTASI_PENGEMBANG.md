# Dokumentasi Teknis & Serah Terima Pengembang

Dokumen ini disiapkan khusus untuk **Tim IT / Pengembang Sekolah SMAN 1 Wanayasa** sebagai referensi lengkap pemeliharaan, pengembangan lanjutan, keamanan, dan operasional server aplikasi **Sistem Pemetaan Peminatan Siswa**.

---

## 1. Arsitektur Sistem

Aplikasi menerapkan arsitektur **Single-Project Fullstack** yang dapat berjalan secara lokal maupun di-deploy sebagai satu proyek terpadu di **Vercel** dengan database **PostgreSQL (Supabase)**.

```mermaid
flowchart LR
    U["Browser Siswa / Admin (HP & Desktop)"] --> V["Vercel Edge Router (vercel.json)"]
    V -->|"/* (Non-API)"| FE["Static SPA (React 18 + Vite + Tailwind v4)"]
    V -->|"/api/*"| API["Vercel Python Serverless (api/index.py)"]
    API -->|"StripApiPrefixMiddleware"| FA["FastAPI App (WEB/backend-web-api/main.py)"]
    FA -->|"SQLAlchemy 2 + psycopg3 (NullPool)"| DB["Supabase PostgreSQL (Transaction Pooler :6543)"]
```

### Cara Kerja Routing Terpadu (`vercel.json` & `api/index.py`)
1. Permintaan ke halaman web (`/*`) diarahkan ke `WEB/web-pemetaan-peminatan/dist/index.html` (React Router SPA).
2. Permintaan ke `/api/*` diarahkan ke Serverless Function `api/index.py`, yang mengimpor instance `app` dari `WEB/backend-web-api/main.py`.
3. Di `main.py`, `StripApiPrefixMiddleware` memotong prefix `/api` dari `scope["path"]` sebelum masuk ke router FastAPI, sehingga endpoint backend tetap konsisten (`/login/`, `/daftar-kelas/`, dst.) baik saat diakses lokal (`http://127.0.0.1:8000/login/`) maupun di produksi (`https://<domain>/api/login/`).
4. `vercel.json` menyertakan `"includeFiles": "WEB/backend-web-api/*.py"` agar seluruh modul Python backend ikut terpaketkan di fungsi Serverless Vercel.

---

## 2. Peta Kode Program

### Root Repositori
| File | Fungsi |
| :--- | :--- |
| `vercel.json` | Konfigurasi build frontend Vite, bundling file backend Python, dan rewrite `/api/*` + SPA fallback. |
| `api/index.py` | Adapter entrypoint Vercel Python yang menambahkan `WEB/backend-web-api` ke `sys.path` dan mengekspor `app`. |
| `requirements.txt` | Daftar dependensi Python yang diinstall otomatis oleh Vercel build runtime. |
| `.vercelignore` | Mengecualikan `.venv`, `node_modules`, `.db`, `.env`, dll. dari paket deploy Vercel. |
| `.gitignore` | Menjaga file rahasia (`.env`), database lokal (`*.db`), dependensi, dan build cache tidak masuk Git. |

### Backend (`WEB/backend-web-api/`)
| File | Fungsi |
| :--- | :--- |
| `main.py` | Definisi FastAPI app, middleware strip `/api`, inisialisasi DB & auto-migrasi skema, seluruh 21 REST endpoint, algoritma SPK SAW 2-tahap, dan generator Excel OpenPyXL. |
| `models.py` | Model ORM SQLAlchemy untuk 5 tabel (`tb_tahun_ajaran`, `tb_users`, `tb_peminatan`, `tb_kelas`, `tb_siswa`). |
| `schemas.py` | Skema validasi request/response Pydantic v2. |
| `database.py` | Konfigurasi SQLAlchemy engine. Menormalisasi `postgres://`/`postgresql://` ke `postgresql+psycopg://`, menyetel `prepare_threshold: None` (wajib untuk Supabase PgBouncer port 6543), dan mengaktifkan `NullPool` saat `VERCEL=1`. |
| `security.py` | Hashing password `PBKDF2-SHA256` (120.000 iterasi + salt 16 byte), pembuatan/verifikasi token JWT `HS256`, serta dependency `get_current_user` dan `require_admin`. |
| `seed.py` | Seeding idempotent saat startup: 1 tahun ajaran aktif default, 6 master peminatan (ID 1–6), dan akun Admin awal jika belum ada. |
| `generate_dummy.py` | CLI generator data dummy siswa (NISN awalan `0099`) untuk uji beban/demo dan fitur `--cleanup` yang aman. |

### Frontend (`WEB/web-pemetaan-peminatan/src/`)
| Path | Fungsi |
| :--- | :--- |
| `main.tsx` | Entrypoint React, membungkus aplikasi dengan `ErrorBoundary`, `BrowserRouter`, `ToastProvider`, `AuthProvider`, `TahunAjaranProvider`. |
| `App.tsx` | Definisi seluruh route publik (`/login`, `/register`), portal siswa (`/siswa/*`), dan portal admin (`/admin/*`) dengan guard `PublicOnlyRoute` & `RequireRole`. |
| `services/api.ts` | Klien Fetch HTTP terpusat, manajemen Bearer JWT header, unduh blob Excel, dan dispatch event `pp:unauthorized` saat status 401. |
| `types/api.ts` | Definisi interface TypeScript dan konstanta `JURUSAN_OPTIONS` (ID 1–6) + helper `getJurusanName`. |
| `context/AuthContext.tsx` | State sesi (`localStorage`: `pp_nisn`, `pp_role`, `pp_token`) dan listener auto-logout saat menerima `pp:unauthorized`. |
| `context/TahunAjaranContext.tsx` | State daftar tahun ajaran Admin, tahun aktif vs tahun terpilih (`isViewingArchive`), dan fungsi `refreshTahunList`. |
| `context/ToastContext.tsx` | Sistem notifikasi toast mengambang (`success`, `error`, `info`). |
| `components/AppLayout.tsx` | Shell responsif (sidebar desktop + bottom navigation mobile), dropdown pemilih Tahun Ajaran Admin, banner mode Arsip, tombol Panduan, dan konfirmasi logout. |
| `components/StudentDetailModal.tsx` | Modal biodata & nilai siswa untuk Admin, berisi aksi **Buka Kunci Nilai** dan **Reset Password Siswa**. |
| `components/HelpGuideModal.tsx` | Modal panduan interaktif kontekstual (berbeda antara tampilan Admin dan Siswa). |
| `components/ConfirmModal.tsx` | Dialog konfirmasi reusable (mendukung tombol `Escape`, klik backdrop, dan slot `children`). |
| `components/ErrorBoundary.tsx` | Penangkap galat render React global dengan tombol pemulihan ramah pengguna. |
| `components/StatusBadge.tsx` | Komponen lencana warna status validasi/kelulusan SPK. |
| `pages/LoginPage.tsx` & `RegisterPage.tsx` | Autentikasi, konfirmasi password, dan prefill NISN pasca-registrasi. |
| `pages/siswa/*` | `SiswaDashboardPage.tsx`, `InputPribadiPage.tsx`, `InputAkademikPage.tsx`, `SiswaProfilePage.tsx`. |
| `pages/admin/*` | `AdminDashboardPage.tsx`, `AdminKuotaPage.tsx`, `AdminKelasPage.tsx`, `AdminDetailKelasPage.tsx`, `AdminProfilePage.tsx`. |

---

## 3. Skema Database

Database terdiri dari **5 tabel relasional** yang otomatis dibuat saat startup (`Base.metadata.create_all`) dan mendukung **PostgreSQL** maupun **SQLite**.

```mermaid
erDiagram
    tb_tahun_ajaran ||--o{ tb_kelas : "memiliki"
    tb_tahun_ajaran ||--o{ tb_siswa : "mencatat"
    tb_users ||--o| tb_siswa : "akun"
    tb_peminatan ||--o{ tb_kelas : "jurusan"
    tb_kelas ||--o{ tb_siswa : "penempatan"

    tb_tahun_ajaran {
        int id_tahun_ajaran PK
        varchar nama_tahun_ajaran UK
        boolean is_active
        timestamp created_at
    }
    tb_users {
        int id_user PK
        varchar username UK
        varchar password_hash
        varchar role
        timestamp created_at
    }
    tb_peminatan {
        int id_peminatan PK
        varchar nama_peminatan UK
        int kapasitas_total
    }
    tb_kelas {
        int id_kelas PK
        int id_tahun_ajaran FK
        varchar nama_kelas
        int id_peminatan FK
        int kuota_kelas
    }
    tb_siswa {
        int id_siswa PK
        int id_user FK
        int id_tahun_ajaran FK
        varchar nisn UK
        varchar nis
        varchar nama_lengkap
        varchar jenis_kelamin
        float nilai_raport
        float nilai_literasi
        float nilai_numerasi
        int id_angket_pilihan FK
        int id_angket_pilihan_2 FK
        float skor_spk
        varchar status_validasi_nilai
        int id_kelas_diterima FK
    }
```

### Catatan Penting Skema & Migrasi
- **Master Peminatan (`tb_peminatan`)** memiliki 6 ID baku hasil seeding:
  `1 = FISIKA`, `2 = KIMIA`, `3 = IPA`, `4 = IPS`, `5 = SOSIOLOGI`, `6 = GEOGRAFI`.
- **Unique Constraint `tb_kelas`**: `(id_tahun_ajaran, nama_kelas)` — nama kelas yang sama (misal `11 IPA 1`) diperbolehkan kembali di tahun ajaran berbeda.
- **Auto-Migrasi Skema (`_ensure_schema_migrations`)**: Saat startup / request pertama, `main.py` memeriksa keberadaan kolom `id_angket_pilihan_2`, `nis`, dan `jenis_kelamin` pada `tb_siswa` via SQLAlchemy `inspect()` dan menjalankan `ALTER TABLE tb_siswa ADD COLUMN ...` secara otomatis jika belum ada (kompatibel database lama SQLite & Supabase PostgreSQL).
- **Relasi `id_kelas_diterima`**: Menggunakan `ondelete="SET NULL"` agar penghapusan/pembaruan kelas tidak menghapus data siswa.

---

## 4. Referensi REST API Endpoint

Di produksi (Vercel), seluruh path di bawah ini diawali dengan `/api` (misal `POST /api/login/`). Saat menjalankan backend lokal langsung di port `8000`, endpoint diakses tanpa prefix `/api` (keduanya didukung berkat `StripApiPrefixMiddleware`).

### Umum & Master
| Method | Path | Akses | Deskripsi |
| :---: | :--- | :--- | :--- |
| `GET` | `/` | Publik | Status layanan & nama tahun ajaran aktif. |
| `GET` | `/health` | Publik | Health check server. |
| `GET` | `/peminatan/` | Publik | Daftar 6 peminatan master beserta total kapasitas tahun aktif. |
| `GET` | `/tahun-ajaran/aktif` | Publik | Informasi tahun ajaran aktif saat ini (ditampilkan di halaman Login/Register). |

### Autentikasi & Akun
| Method | Path | Akses | Deskripsi |
| :---: | :--- | :--- | :--- |
| `POST` | `/register/` | Publik | Mendaftarkan akun siswa baru ke tahun ajaran aktif (`nisn`, `nama_lengkap`, `password`). |
| `POST` | `/login/` | Publik | Login siswa (NISN) atau admin (username). Mengembalikan JWT `access_token`, `role`, dan `nisn`. |
| `PUT` | `/reset-password-siswa/{nisn}` | **Admin** | Mereset password akun siswa (`{ "password_baru": "..." }`, min. 4 karakter). Tidak dapat mereset akun admin. |
| `DELETE` | `/hapus-siswa/{nisn}` | **Admin** | Menghapus permanen profil `tb_siswa` beserta akun login `tb_users` (`role == "siswa"`). Tidak dapat menghapus akun admin. |

### Profil & Nilai Siswa
| Method | Path | Akses | Deskripsi |
| :---: | :--- | :--- | :--- |
| `GET` | `/profil-siswa/{nisn}` | **Siswa (milik sendiri) / Admin** | Mengambil profil lengkap, nilai, pilihan 1 & 2, skor SPK, status validasi, dan info tahun ajaran. |
| `PUT` | `/update-profil/` | **Siswa (milik sendiri) / Admin** | Memperbarui biodata pribadi, orang tua, dan wali (diblokir untuk tahun ajaran arsip). |
| `PUT` | `/update-nilai/` | **Siswa (milik sendiri) / Admin** | Menyimpan `nilai_raport` (0–100), `nilai_literasi` (0–150), `nilai_numerasi` (0–150), `id_angket_pilihan`, dan `id_angket_pilihan_2` (harus berbeda). Terkunci otomatis setelah tersimpan. |
| `PUT` | `/buka-kunci-nilai/{nisn}` | **Admin** | Mereset nilai akademik, pilihan, skor SPK, dan penempatan kelas siswa (hanya tahun ajaran aktif) agar siswa bisa input ulang. |

### Manajemen Tahun Ajaran, Kuota, SPK & Pelaporan (Khusus Admin)
| Method | Path | Akses | Deskripsi |
| :---: | :--- | :--- | :--- |
| `GET` | `/tahun-ajaran/` | **Admin** | Daftar seluruh tahun ajaran beserta ringkasan (`jumlah_siswa`, `jumlah_sudah_isi_nilai`, `jumlah_kelas`, `jumlah_diterima`, `jumlah_ditolak`, `total_kuota`). |
| `POST` | `/tahun-ajaran/` | **Admin** | Membuat & mengaktifkan tahun ajaran baru (`nama_tahun_ajaran`, `salin_struktur_kelas`). Tahun lama otomatis menjadi arsip. |
| `PUT` | `/tahun-ajaran/{id_tahun_ajaran}/aktifkan` | **Admin** | Mengaktifkan kembali tahun ajaran tertentu. |
| `POST` | `/tahun-ajaran/{id_tahun_ajaran}/reset` | **Admin** | Menghapus seluruh data & akun siswa pada tahun ajaran tertentu (`{ "hapus_kelas": false|true }`). Tidak memengaruhi akun Admin maupun tahun ajaran lain. |
| `DELETE` | `/tahun-ajaran/{id_tahun_ajaran}` | **Admin** | Menghapus permanen arsip tahun ajaran non-aktif beserta seluruh siswa, akun siswa, dan kelas di dalamnya (ditolak jika tahun masih aktif). |
| `POST` | `/setup-peminatan/` | **Admin** | Menyimpan/memperbarui daftar kelas dan kuota untuk satu peminatan pada tahun ajaran aktif (`nama_peminatan`, `daftar_kelas[]`). |
| `POST` | `/eksekusi-penjurusan-global/` | **Admin** | Menjalankan algoritma SPK SAW + filter 2 tahap untuk seluruh siswa tahun ajaran aktif yang telah mengisi nilai. |
| `GET` | `/daftar-kelas/` | **Admin** | Daftar kelas beserta `id_peminatan`, `nama_peminatan`, `kuota_maksimal`, dan `terisi`. Mendukung query `?tahun_ajaran_id=`. |
| `GET` | `/kelas/{id_kelas}/siswa` | **Admin** | Daftar siswa yang ditempatkan di kelas tertentu beserta jalur (`Pilihan 1` / `Pilihan 2`) dan skor SPK. |
| `GET` | `/siswa-ditolak/` | **Admin** | Daftar siswa berstatus ditolak/kuota penuh. Mendukung query `?tahun_ajaran_id=`. |
| `GET` | `/cari-siswa/` | **Admin** | Pencarian siswa berdasarkan nama, NISN, atau NIS (`?q=...&tahun_ajaran_id=...&semua_tahun=true|false&tampilkan_semua=true|false`). |
| `GET` | `/export-laporan/` | **Admin** | Mengunduh file Microsoft Excel `.xlsx` multi-sheet (*Data Mentah*, *Data Setelah Diolah*, *Jurusan ...* [NIS, NISN, Nama Siswa, Jenis Kelamin (L/P), Nilai Raport, Literasi, Numerasi, Kelas], *Kelas ...* [NIS, NISN, Nama Siswa, Jenis Kelamin (L/P)], dan *Daftar Akun Siswa*). Mendukung query `?tahun_ajaran_id=`. |

---

## 5. Spesifikasi Algoritma SPK (SAW + Filter 2 Tahap)

Implementasi berada di fungsi `eksekusi_penjurusan_global()` dalam `WEB/backend-web-api/main.py`:

1. **Populasi Evaluasi**: Hanya siswa pada **Tahun Ajaran Aktif** yang ketiga nilainya (`nilai_raport`, `nilai_literasi`, `nilai_numerasi`) tidak `NULL`.
2. **Normalisasi Benefit (SAW)**:
   - $r_{\text{raport}} = \dfrac{\text{nilai\_raport}}{\max(\text{nilai\_raport})}$
   - $r_{\text{literasi}} = \dfrac{\text{nilai\_literasi}}{\max(\text{nilai\_literasi})}$
   - $r_{\text{numerasi}} = \dfrac{\text{nilai\_numerasi}}{\max(\text{nilai\_numerasi})}$
3. **Perhitungan Skor Akhir**:
   $$\text{Skor SPK} = 0.50 \times r_{\text{raport}} + 0.25 \times r_{\text{literasi}} + 0.25 \times r_{\text{numerasi}}$$
4. **Pemeringkatan & Tie-Breaker**: Siswa diurutkan menurun berdasarkan tuple `(skor_spk, nilai_raport, nilai_literasi, nilai_numerasi)`.
5. **Distribusi Kuota 2 Tahap**:
   - **Tahap 1 (Pilihan 1)**: Setiap siswa (dari peringkat tertinggi) dialokasikan ke kelas pertama yang masih memiliki kuota pada jurusan `id_angket_pilihan`. Jika diterima, status menjadi `DITERIMA DI <NAMA_KELAS> (PILIHAN 1)`.
   - **Tahap 2 (Pilihan 2)**: Siswa yang belum tertampung di Tahap 1 diseleksi ulang (tetap berurutan dari skor tertinggi) ke sisa kuota jurusan `id_angket_pilihan_2`. Jika diterima, status menjadi `DITERIMA DI <NAMA_KELAS> (PILIHAN 2)`.
   - **Siswa Tertolak**: Jika kuota Pilihan 1 dan Pilihan 2 sama-sama penuh, status menjadi `DITOLAK DARI <P1> & <P2> (KUOTA PENUH)`.

---

## 6. Konfigurasi Environment Variables

### Backend (Vercel Project Settings / `WEB/backend-web-api/.env`)
| Variabel | Wajib | Contoh / Default | Keterangan |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Ya (Prod) | `postgresql://postgres.<REF>:<PASS>@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres?sslmode=require` | Gunakan **Transaction Pooler (port 6543)** di Supabase untuk Vercel Serverless. Default lokal: `sqlite:///./pemetaan_web.db`. |
| `JWT_SECRET` | Ya (Prod) | *(random string ≥ 32 karakter)* | Kunci penandatanganan token JWT HS256. **Wajib diganti** di produksi. |
| `JWT_EXPIRE_HOURS` | Tidak | `168` | Masa berlaku sesi login dalam jam (`168` = 7 hari). |
| `DEFAULT_TAHUN_AJARAN` | Tidak | `2026/2027` | Tahun ajaran awal yang dibuat saat database masih kosong. |
| `DEFAULT_ADMIN_USERNAME` | Tidak | `admin` | Username akun admin awal saat seeding pertama kali. |
| `DEFAULT_ADMIN_PASSWORD` | Ya (Prod) | *(password kuat)* | Password akun admin awal saat seeding pertama kali. |
| `CORS_ORIGINS` | Tidak | `http://localhost:5173,http://127.0.0.1:5173` | Daftar origin yang diizinkan (pisahkan koma) jika frontend & backend dihosting di domain berbeda. |

### Frontend (`WEB/web-pemetaan-peminatan/.env`)
| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `/api` | Default `/api` bekerja otomatis di produksi Vercel maupun lokal (via Vite dev proxy `/api` → `http://127.0.0.1:8000`). Hanya perlu diubah jika backend dihosting di domain terpisah. |

---

## 7. Pengujian Data Dummy & Pembersihan

Script `WEB/backend-web-api/generate_dummy.py` disediakan untuk simulasi skala sekolah (misalnya 500 siswa). Seluruh akun dummy menggunakan NISN berawalan `0099` sehingga aman dipisahkan dari data asli.

```powershell
cd "WEB/backend-web-api"

# Membuat 500 siswa dummy + contoh 12 kelas (total kuota 432) pada DB lokal
.\.venv\Scripts\python.exe generate_dummy.py --count 500 --with-kelas

# Mengisi data dummy ke Supabase (ganti URL dengan Transaction Pooler Anda)
.\.venv\Scripts\python.exe generate_dummy.py --count 500 --db-url "postgresql://..."

# WAJIB dijalankan sebelum pemakaian resmi: hapus seluruh data dummy (awalan NISN 0099)
.\.venv\Scripts\python.exe generate_dummy.py --cleanup
# atau untuk Supabase:
.\.venv\Scripts\python.exe generate_dummy.py --cleanup --db-url "postgresql://..."
```

> Password login seluruh akun siswa dummy adalah `siswa123`.

---

## 8. Build, Verifikasi & Deployment Produksi

### Verifikasi Build Frontend Lokal
```powershell
cd "WEB/web-pemetaan-peminatan"
npm run build
```
Perintah di atas menjalankan `tsc -b && vite build` untuk memastikan tidak ada galat tipe TypeScript maupun bundling produksi.

### Update & Redeploy ke Vercel
Karena repositori GitHub terhubung langsung ke Vercel (`branch: main`), setiap pembaruan kode cukup didorong ke GitHub:

```powershell
git status
git add .
git commit -m "deskripsi perubahan"
git push origin main
```
Vercel otomatis membangun ulang Frontend (`dist/`) dan Python API (`api/index.py`). Panduan setup awal Supabase & Vercel secara rinci dapat dilihat di [WEB/DEPLOY_SUPABASE_VERCEL.md](./WEB/DEPLOY_SUPABASE_VERCEL.md).

---

## 9. Pemeliharaan & Troubleshooting

| Gejala / Kendala | Penyebab Umum | Solusi |
| :--- | :--- | :--- |
| `FATAL: password authentication failed for user "postgres"` di log Vercel | Username atau password `DATABASE_URL` salah atau mengandung karakter khusus tak ter-encode (`@`, `#`, `$`, `?`). | Reset password database di Supabase menjadi alfanumerik (huruf & angka saja) dan pastikan username pooler berformat `postgres.<project_ref>` pada port `6543`. |
| `ModuleNotFoundError: No module named 'psycopg'` di log Vercel | Dependensi `psycopg[binary]` terhapus dari root `requirements.txt`. | Pastikan `psycopg[binary]>=3.2.0` tercantum di `requirements.txt` root dan `WEB/backend-web-api/requirements.txt`. |
| `DuplicatePreparedStatement` di PostgreSQL | Menggunakan PgBouncer Transaction Pooler tanpa mematikan prepared statement. | Jangan hapus `prepare_threshold: None` di `WEB/backend-web-api/database.py`. |
| Data dummy tidak tampil di website produksi | Script `generate_dummy.py` dijalankan tanpa `--db-url`, sehingga hanya masuk ke SQLite lokal (`pemetaan_web.db`). | Jalankan dengan parameter `--db-url "<DATABASE_URL_SUPABASE>"`. |
| Admin lupa password akun `admin` | Lupa sandi atau perlu rotasi berkala. | Buat hash baru dengan `python -c "import security; print(security.hash_password('PasswordBaruKuat'))"` lalu perbarui kolom `password_hash` di tabel `tb_users` melalui SQL Editor Supabase. |
| Backup Database Tahunan | Persiapan audit sekolah atau sebelum naik versi besar. | Gunakan fitur **Download Laporan Excel** per tahun ajaran + lakukan **Backup / Dump PostgreSQL** secara berkala melalui Dashboard Supabase (*Database → Backups*). |
