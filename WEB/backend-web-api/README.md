# Backend & Database Khusus Website — Pemetaan Peminatan SMAN 1 Wanayasa

Backend FastAPI terpisah yang memiliki **database sendiri** (`pemetaan_web.db` SQLite lokal, atau dapat diarahkan ke PostgreSQL/Supabase baru lewat `.env`), sepenuhnya terisolasi dari backend & database aplikasi Android.

## Peningkatan Dibanding Backend Lama

- **Database terisolasi**: Default menggunakan SQLite lokal `pemetaan_web.db` (bukan database Supabase Android).
- **Multi-Tahun Ajaran & Arsip Histori**: Fitur reset destruktif diganti dengan **Buat Tahun Ajaran Baru** (`POST /tahun-ajaran/`). Data siswa, kelas, kuota, dan hasil SPK setiap tahun ajaran tetap tersimpan permanen di database dan bisa ditinjau maupun diekspor ke Excel kapan saja.
- **Password terenkripsi**: Menggunakan PBKDF2-SHA256 dengan random salt (tidak lagi plain text).
- **Autentikasi Bearer Token (JWT HS256)** & **Proteksi Role Admin**: Endpoint sensitif seperti `tahun-ajaran`, `setup-peminatan`, `eksekusi-penjurusan-global`, `buka-kunci-nilai`, dan `export-laporan` hanya dapat diakses oleh Admin yang sudah login.
- **Auto-Seeding**: Otomatis membuat 6 master jurusan (`FISIKA`, `KIMIA`, `IPA`, `IPS`, `SOSIOLOGI`, `GEOGRAFI`), Tahun Ajaran aktif awal (`2026/2027`), dan akun Admin awal saat server pertama kali dijalankan.

## Akun Admin Default

Diatur di file `.env`:
- **Username**: `admin`
- **Password**: `admin123`

*(Ubah `DEFAULT_ADMIN_PASSWORD` dan `JWT_SECRET` di `.env` sebelum deploy ke produksi).*

## Menjalankan Secara Lokal

```bash
cd WEB/backend-web-api
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

API berjalan di `http://127.0.0.1:8000` (dokumentasi interaktif Swagger di `http://127.0.0.1:8000/docs`).
