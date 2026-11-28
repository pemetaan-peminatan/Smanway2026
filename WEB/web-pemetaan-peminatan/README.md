# Website Pemetaan Peminatan — SMAN 1 Wanayasa

Versi web modern & responsif dari aplikasi Android **Pemetaan Peminatan SMAN 1 Wanayasa**, dibangun menggunakan **React + Vite + TypeScript + Tailwind CSS** dan terhubung ke **backend & database terpisah** (`backend-web-api/`, default `http://127.0.0.1:8000`).

## Fitur Utama

### Autentikasi
- Login Siswa (NISN) & Admin (Username) dengan penyimpanan sesi otomatis
- Pendaftaran akun siswa baru

### Portal Siswa
- **Beranda**: Status pemetaan SPK real-time, ringkasan nilai, dan penguncian otomatis input akademik setelah disimpan
- **Data Pribadi & Keluarga**: Biodata siswa, orang tua, wali (opsional), dan sinkronisasi alamat otomatis
- **Nilai & Angket Peminatan**: Input nilai raport (0–100), literasi (0–150), numerasi (0–150), serta pilihan peminatan jurusan
- **Profil Siswa**: Ringkasan lengkap biodata dan status pemetaan

### Portal Admin
- **Dashboard SPK**: Ringkasan kuota & tombol **Eksekusi Penjurusan Global** beserta tabel peringkat teratas
- **Pengaturan Kuota**: Konfigurasi jurusan dan daftar kelas dinamis
- **Data Kelas & Pencarian Siswa**: Pencarian siswa global (nama/NISN), daftar siswa tertolak, daftar kelas & kapasitas terisi
- **Detail Kelas**: Filter real-time, pengurutan (Skor SPK / Abjad A–Z), modal biodata lengkap, dan **Buka Kunci Nilai**
- **Laporan & Sistem**: Unduh laporan Excel multi-sheet (`.xlsx`) dan **Reset Tahun Ajaran**

## Menjalankan Secara Lokal

```bash
cd WEB/web-pemetaan-peminatan
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`.

## Konfigurasi Backend API

Default mengarah ke backend baru yang terpisah (`WEB/backend-web-api`):

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Pastikan backend baru dijalankan terlebih dahulu:

```bash
cd WEB/backend-web-api
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

## Build Produksi & Deploy ke Vercel

```bash
npm run build
```

File `vercel.json` sudah disiapkan agar routing SPA berjalan lancar saat di-deploy ke Vercel.
