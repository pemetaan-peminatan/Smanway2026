# Panduan Penggunaan Aplikasi — SMAN 1 Wanayasa

Panduan ini disusun sebagai buku petunjuk operasional sehari-hari bagi **Admin / Guru BK** dan **Siswa** dalam menggunakan Website **Sistem Pemetaan Peminatan SMAN 1 Wanayasa**.

> **Tips Cepat:** Di dalam website juga tersedia tombol **Panduan Penggunaan** (ikon tanda tanya `?`) pada menu sebelah kiri (komputer) atau pojok kanan atas (HP) yang dapat dibuka kapan saja.

---

## Bagian 1: Panduan untuk Admin / Guru BK

### 1.1 Masuk ke Portal Admin
1. Buka alamat website sekolah di browser (Chrome / Edge / Safari di komputer maupun HP).
2. Masukkan **Username Admin** dan **Password Admin** yang diberikan oleh tim pengembang/IT sekolah.
3. Klik **Masuk**. Anda akan diarahkan ke halaman **Dashboard Admin**.

### 1.2 Alur Kerja Tahunan Admin (4 Langkah Utama)
Di halaman **Dashboard Admin**, tersedia panel **Alur Kerja Pemetaan** yang menandai progres persiapan secara otomatis:

| Langkah | Tugas Admin / BK | Menu di Website |
| :---: | :--- | :--- |
| **1** | Mengatur daftar kelas dan kapasitas maksimal (kuota) untuk setiap peminatan. | **Pengaturan Kuota** |
| **2** | Memantau siswa mendaftar akun dan mengisi biodata + nilai + Pilihan 1 & 2. | **Dashboard** & **Data Kelas & Siswa** |
| **3** | Menjalankan pemetaan massal otomatis berdasarkan nilai dan kuota kelas. | **Dashboard** |
| **4** | Meninjau hasil kelas & siswa tertolak, lalu mengunduh laporan Excel (`.xlsx`). | **Data Kelas & Siswa** & **Tahun Ajaran & Laporan** |

---

### 1.3 Mengatur Kuota & Daftar Kelas
1. Buka menu **Pengaturan Kuota**.
2. Pilih jurusan pada kolom **Pilih Jurusan / Peminatan** (`FISIKA`, `KIMIA`, `IPA`, `IPS`, `SOSIOLOGI`, atau `GEOGRAFI`).
   - Jika jurusan tersebut **sudah pernah diatur**, daftar kelas & kuotanya akan **otomatis terisi** di form sehingga Anda mudah mengeditnya.
   - Anda juga dapat mengklik langsung kartu kelas pada panel kanan (**Kelas TA ...**) untuk memuat jurusan tersebut ke form.
3. Isi **Nama Kelas** (contoh: `11 IPA 1`, `11 IPA 2`) dan **Kuota** (contoh: `36`).
4. Klik **Tambah Kelas** jika ingin menambah rombel dalam jurusan yang sama, atau ikon tempat sampah untuk menghapus baris tambahan.
5. Periksa **Estimasi Total Kuota**, lalu klik **Simpan Pengaturan Kuota**.
6. Ulangi untuk semua jurusan yang dibuka pada tahun ajaran tersebut.

> **Perhatian:** Jika Anda mengubah susunan kelas pada jurusan yang sudah memiliki siswa tertempatkan, sistem akan menampilkan dialog konfirmasi. Penempatan siswa pada jurusan tersebut akan dikosongkan sementara sampai Anda menjalankan ulang **Penjurusan Global**.

---

### 1.4 Memantau Pendaftaran & Menjalankan Penjurusan Global
1. Buka **Dashboard Admin**.
2. Pantau kartu statistik utama:
   - **Akun Siswa**: menampilkan total siswa yang sudah mendaftar akun dan berapa siswa yang sudah mengisi nilai.
   - **Total Kelas**, **Total Kapasitas**, **Siswa Diterima**, dan **Sisa Kuota**.
3. Setelah kuota kelas diatur dan seluruh/sebagian besar siswa selesai mengisi nilai akademik, klik tombol **Jalankan Penjurusan Global** → klik **Ya, Jalankan Sekarang**.
4. Sistem secara otomatis akan:
   - Menghitung skor akhir dari **Nilai Rapor (50%)**, **Literasi (25%)**, dan **Numerasi (25%)**.
   - **Tahap 1**: Memeringkat siswa berdasarkan skor akhir tertinggi dan menempatkannya ke kelas sesuai **Pilihan 1 (Utama)**.
   - **Tahap 2**: Siswa yang tidak tertampung di Pilihan 1 (kuota penuh) akan diseleksi ulang ke sisa kuota **Pilihan 2 (Alternatif)**.
   - Siswa yang tidak tertampung di Pilihan 1 maupun Pilihan 2 akan masuk ke daftar **Siswa Tertolak / Kuota Penuh**.
5. Anda dapat menjalankan **Penjurusan Global** berkali-kali apabila ada penambahan siswa baru, perubahan kuota, atau perbaikan nilai siswa.

---

### 1.5 Memeriksa Kelas, Mencari Siswa, Buka Kunci Nilai & Reset Password
Buka menu **Data Kelas & Siswa**:

- **Filter Kelas per Peminatan**: Klik tombol filter (`Semua`, `FISIKA`, `KIMIA`, `IPA`, `IPS`, `SOSIOLOGI`, `GEOGRAFI`) untuk menyaring kartu kelas dengan cepat.
- **Melihat Daftar Siswa per Kelas**: Klik salah satu kartu kelas. Di halaman detail kelas, Anda dapat mencari siswa berdasarkan Nama/NISN serta mengubah urutan tampilan (**Skor Akhir Tertinggi** atau **Abjad A–Z**).
- **Melihat Siswa Tertolak**: Klik banner merah **Daftar Siswa Tertolak / Kuota Penuh** (jumlah siswa tertolak tampil langsung pada badge). Guru BK dapat menggunakan daftar ini untuk tindak lanjut/konseling atau penyesuaian kuota.
- **Pencarian Siswa Global & Semua Akun**: Ketik **Nama Lengkap**, **NISN**, atau **NIS** pada kolom pencarian di bagian atas, atau klik tombol **Semua Akun** untuk menampilkan seluruh siswa yang sudah mendaftar akun (termasuk yang belum mengisi nilai). Centang *"Cari di seluruh histori tahun ajaran"* jika ingin mencari siswa dari angkatan tahun sebelumnya.

#### Membuka Kunci Nilai Siswa (Jika Siswa Salah Input)
1. Cari nama/NISN siswa lalu klik baris atau kartu siswa untuk membuka jendela **Detail Siswa**.
2. Klik tombol **Buka Kunci Nilai** di bagian bawah jendela, lalu konfirmasi.
3. Nilai akademik dan status siswa akan direset sehingga siswa dapat login kembali dan mengisi ulang nilai serta pilihan peminatan yang benar.
4. Setelah siswa selesai memperbaiki data, jalankan kembali **Penjurusan Global** di Dashboard.

#### Mereset Password Siswa (Jika Siswa Lupa Password)
1. Cari nama/NISN siswa lalu buka jendela **Detail Siswa**.
2. Klik tombol **Reset Password**.
3. Ketik password baru (minimal 4 karakter) atau klik tombol pintas **Gunakan NISN sebagai Password**.
4. Klik **Simpan Password** dan informasikan kata sandi baru tersebut kepada siswa yang bersangkutan.

#### Menghapus Akun & Data Siswa (Jika Ada Akun Ganda / Salah NISN / Siswa Pindah)
1. Cari siswa melalui pencarian, tombol **Semua Akun**, atau dari daftar kelas, lalu buka jendela **Detail Siswa**.
2. Klik tombol merah **Hapus Siswa** di bagian bawah jendela, lalu konfirmasi.
3. Akun login beserta seluruh biodata, nilai, dan penempatan kelas siswa tersebut akan terhapus permanen.

---

### 1.6 Mengunduh Laporan Excel (`.xlsx`)
1. Buka menu **Tahun Ajaran & Laporan**.
2. Pada bagian **Riwayat Tahun Ajaran**, klik tombol **Excel** pada tahun ajaran mana pun yang ingin diunduh (baik tahun aktif maupun tahun arsip), **atau** klik tombol hijau **Unduh Laporan Excel** di bagian bawah.
3. File `.xlsx` yang diunduh sudah terbagi rapi menjadi beberapa lembar (*sheet*):
   - **Data Mentah**: Biodata lengkap, nilai, dan Pilihan 1 & 2 seluruh siswa.
   - **Data Setelah Diolah**: Ditambah Skor Akhir, Status Kelulusan, Jurusan Diterima, dan Kelas Penempatan.
   - **Sheet per Jurusan**: Rekap siswa diterima per peminatan dengan kolom ringkas: `NIS`, `NISN`, `Nama Siswa`, `Jenis Kelamin (L/P)`, `Nilai Raport`, `Literasi`, `Numerasi`, dan `Kelas`.
   - **Sheet per Kelas**: Daftar peserta didik per rombel kelas (siap dicetak/dibagikan ke wali kelas) dengan kolom ringkas: `NIS`, `NISN`, `Nama Siswa`, dan `Jenis Kelamin (L/P)`.
   - **Daftar Akun Siswa**: Rekap NISN, nama, dan status kelengkapan data.

---

### 1.7 Membuka Tahun Ajaran Baru & Mengakses Arsip Histori
Saat memasuki tahun pelajaran baru (misalnya dari `2026/2027` ke `2027/2028`), **data lama tidak perlu dihapus**:
1. Buka menu **Tahun Ajaran & Laporan**.
2. Pada kotak **Buat Data Tahun Ajaran Baru**, masukkan nama tahun ajaran baru (contoh: `2027/2028`).
3. Centang opsi **Salin struktur kelas & kuota** jika ingin menyalin nama-nama kelas dan kuota tahun sebelumnya (dimulai dengan 0 siswa agar tidak perlu mengetik ulang).
4. Klik **Buat & Aktifkan**, lalu konfirmasi.
5. Data tahun ajaran sebelumnya otomatis tersimpan sebagai **Arsip Histori**.

#### Cara Melihat Data Tahun Ajaran Sebelumnya (Mode Arsip)
- Gunakan dropdown **Tahun Ajaran** di sidebar kiri (atau bagian atas layar HP), lalu pilih tahun ajaran bertanda **(Arsip)**.
- Seluruh menu (*Dashboard*, *Pengaturan Kuota*, *Data Kelas & Siswa*, dan *Export Excel*) akan menampilkan data tahun tersebut dalam mode **Hanya Baca (Read-Only)** sehingga data sejarah tetap aman.
- Klik tombol **Kembali ke Tahun Aktif** pada banner kuning untuk kembali mengelola periode berjalan.

#### Cara Reset Data Tahun Ajaran atau Menghapus Arsip
Jika sekolah ingin mengosongkan kembali data uji coba pada suatu tahun ajaran:
1. Buka menu **Tahun Ajaran & Laporan**, lalu gulir ke bagian **Zona Berbahaya — Reset Data Tahun Ajaran**.
2. Tentukan apakah ingin tetap mempertahankan daftar kelas & kuota (default) atau mencentang *"Juga hapus seluruh daftar kelas & kuota"*.
3. Klik **Reset Tahun Ajaran**, ketik kata **`RESET`**, lalu konfirmasi. Seluruh akun & data siswa pada tahun ajaran tersebut akan dibersihkan tanpa menyentuh akun Admin maupun arsip tahun ajaran lain.
4. Untuk menghapus sebuah tahun ajaran **Arsip** yang tidak lagi dibutuhkan, klik tombol merah **Hapus** pada baris tahun ajaran arsip di daftar **Riwayat Tahun Ajaran**, lalu ketik **`HAPUS`** untuk mengonfirmasi.

---

## Bagian 2: Panduan untuk Siswa

### 2.1 Mendaftar Akun Baru
1. Buka website pemetaan peminatan SMAN 1 Wanayasa.
2. Pada halaman Login, klik **Daftar sekarang**.
3. Isi formulir pendaftaran:
   - **NISN**: Nomor Induk Siswa Nasional Anda (pastikan benar).
   - **Nama Lengkap**: Tulis sesuai ijazah/akta kelahiran.
   - **Password**: Buat kata sandi minimal 4 karakter yang mudah Anda ingat.
   - **Konfirmasi Password**: Ketik ulang kata sandi yang sama hingga muncul tanda hijau *"Password cocok"*.
4. Klik **Daftar Akun**. Setelah berhasil, Anda akan diarahkan otomatis ke halaman Login dengan NISN sudah terisi.

### 2.2 Masuk & Memantau Progres
1. Masukkan **NISN** dan **Password**, lalu klik **Masuk**.
2. Di halaman **Beranda**, perhatikan kotak **Tahapan Pemetaan Peminatan Anda** yang menunjukkan 3 langkah wajib:
   - **Tahap 1**: Lengkapi Biodata
   - **Tahap 2**: Isi Nilai & Pilihan 1–2
   - **Tahap 3**: Pantau Hasil Penempatan Kelas

### 2.3 Langkah 1 — Mengisi Data Pribadi & Keluarga
1. Klik kartu **Data Pribadi & Keluarga** (atau menu **Data Pribadi**).
2. Isi seluruh bagian dengan benar:
   - **Biodata Siswa**: NIS (Nomor Induk Siswa), Jenis Kelamin (`L`/`P`), tempat lahir, tanggal lahir, alamat lengkap, status dalam keluarga, anak ke-, dan asal sekolah (SMP/MTs).
   - **Data Orang Tua**: Nama & pekerjaan ayah/ibu, alamat (tersedia centang *"Sama dengan alamat siswa"*), dan nomor HP/WhatsApp aktif.
   - **Data Wali**: Bersifat opsional (boleh dikosongkan jika tinggal bersama orang tua kandung).
3. Klik **Simpan Data Pribadi**. Biodata masih dapat diperbarui kapan saja selama tahun ajaran aktif.

### 2.4 Langkah 2 — Mengisi Nilai Akademik & Pilihan Peminatan 1 & 2
1. Klik kartu **Nilai & Angket Peminatan** (atau menu **Nilai & Angket**).
2. Masukkan angka sesuai dokumen resmi Anda:
   - **Rata-rata Nilai Raport** (rentang `0 – 100`, bobot **50%**)
   - **Skor Psikotes Literasi** (rentang `0 – 150`, bobot **25%**)
   - **Skor Psikotes Numerasi** (rentang `0 – 150`, bobot **25%**)
   > Gunakan tanda titik `.` untuk nilai desimal, contoh: `87.5`.
3. Pilih **Peminatan Pilihan 1 (Prioritas Utama)** — jurusan utama yang paling Anda minati.
4. Pilih **Peminatan Pilihan 2 (Alternatif)** — jurusan cadangan apabila kuota Pilihan 1 penuh (harus berbeda dari Pilihan 1).
5. Klik **Simpan Data Akademik**.
6. Akan muncul **jendela konfirmasi pratinjau** yang menampilkan ringkasan nilai dan kedua pilihan Anda. Periksa kembali dengan teliti, lalu klik **Ya, Simpan & Kunci**.

> **Penting:** Setelah dikunci, data nilai dan pilihan peminatan tidak dapat diubah sendiri oleh siswa demi menjaga keadilan seleksi. Jika terjadi kesalahan ketik, segera hubungi **Guru BK / Admin Sekolah**.

### 2.5 Langkah 3 — Melihat Hasil Penempatan Kelas
- Setelah panitia sekolah selesai menjalankan pemetaan, hasil kelas Anda akan langsung tampil pada banner utama di halaman **Beranda** serta di menu **Profil Saya**:
  - **Hijau (`DITERIMA DI ...`)**: Anda telah ditempatkan pada kelas tersebut (baik melalui jalur Pilihan 1 maupun Pilihan 2).
  - **Biru (`Menunggu Proses Pemetaan`)**: Data Anda sudah masuk dan menunggu eksekusi pemetaan oleh sekolah.
  - **Merah (`DITOLAK ... KUOTA PENUH`)**: Kuota pada Pilihan 1 dan Pilihan 2 sudah penuh. Silakan menemui Guru BK untuk arahan penempatan lanjutan.

---

## Bagian 3: Pertanyaan Umum (FAQ)

**1. Bagaimana jika siswa salah mengetik nilai raport atau salah memilih jurusan setelah terkunci?**  
Siswa cukup melapor ke Guru BK / Admin Sekolah dengan menyebutkan **NISN**. Admin akan membuka detail siswa tersebut lalu menekan tombol **Buka Kunci Nilai**, sehingga siswa dapat mengisi ulang data akademiknya.

**2. Bagaimana jika siswa lupa password login?**  
Siswa melapor ke Admin / Guru BK dengan menyebutkan **NISN**. Admin membuka detail siswa tersebut lalu menekan tombol **Reset Password** dan menetapkan kata sandi baru (misalnya disamakan sementara dengan NISN).

**3. Kenapa saya tiba-tiba kembali ke halaman Login saat sedang membuka website?**  
Demi keamanan, sesi login memiliki masa berlaku (default 7 hari). Jika sesi berakhir, sistem akan menampilkan pemberitahuan dan mengarahkan Anda ke halaman Login untuk masuk kembali. Seluruh data yang sudah disimpan tetap aman di database.

**4. Apakah data siswa tahun lalu akan hilang jika Admin membuat Tahun Ajaran baru?**  
**Tidak.** Seluruh data siswa, nilai, kelas, dan hasil pemetaan tahun ajaran lama tersimpan permanen sebagai **Arsip Histori** di database, tetap dapat dilihat lewat pemilih Tahun Ajaran, dan tetap bisa diunduh ke Excel kapan saja.

**5. Bagaimana cara perhitungan skor pemetaan?**  
Sistem menormalisasi nilai setiap siswa terhadap nilai tertinggi pada tahun ajaran yang sama dengan pembobotan:
- Nilai Rapor: **50%**
- Skor Literasi: **25%**
- Skor Numerasi: **25%**  
Pemilihan jurusan (**Pilihan 1** dan **Pilihan 2**) bertindak sebagai filter prioritas penempatan ke kuota kelas yang tersedia.
