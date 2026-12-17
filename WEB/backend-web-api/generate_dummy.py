r"""Generator data dummy siswa untuk pengujian aplikasi Pemetaan Peminatan SMAN 1 Wanayasa.

Contoh penggunaan:
  # 1. Isi 500 siswa dummy ke database lokal (pemetaan_web.db)
  .\.venv\Scripts\python.exe generate_dummy.py --count 500

  # 2. Sekaligus buat contoh struktur kelas (12 kelas, total kuota 432) agar langsung siap SPK
  .\.venv\Scripts\python.exe generate_dummy.py --count 500 --with-kelas

  # 3. Isi 500 siswa dummy ke database Supabase (produksi / staging)
  .\.venv\Scripts\python.exe generate_dummy.py --count 500 --db-url "postgresql://postgres.<REF>:<PASS>@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres?sslmode=require"

  # 4. Hapus kembali semua siswa dummy (NISN awalan 0099) tanpa menyentuh data asli
  .\.venv\Scripts\python.exe generate_dummy.py --cleanup
"""

import argparse
import os
import random
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))

DUMMY_NISN_PREFIX = "0099"
DEFAULT_DUMMY_PASSWORD = "siswa123"

NAMA_DEPAN_L = [
    "Aditya", "Agung", "Ahmad", "Aji", "Aldi", "Alif", "Andi", "Angga", "Arief",
    "Arif", "Asep", "Bagas", "Bagus", "Bayu", "Bima", "Budi", "Candra", "Dani",
    "Dede", "Deni", "Dimas", "Dwi", "Eka", "Fajar", "Farhan", "Fauzan", "Fikri",
    "Galih", "Gilang", "Hadi", "Hafiz", "Hendra", "Ihsan", "Ilham", "Indra",
    "Iqbal", "Irfan", "Jajang", "Kurnia", "Lutfi", "Maulana", "Muhammad", "Naufal",
    "Nugraha", "Panji", "Putra", "Rafi", "Rahmat", "Raka", "Rama", "Rangga",
    "Reza", "Ridwan", "Rifki", "Riki", "Rio", "Rizki", "Rizky", "Roni", "Sandika",
    "Satria", "Taufik", "Teguh", "Wahyu", "Wildan", "Yoga", "Yogi", "Yusuf", "Zaki",
]

NAMA_DEPAN_P = [
    "Adinda", "Aisyah", "Alia", "Amalia", "Amelia", "Ananda", "Anggi", "Anisa",
    "Annisa", "Aulia", "Ayu", "Bunga", "Cahya", "Citra", "Desi", "Devi", "Dewi",
    "Dina", "Dinda", "Eka", "Elsa", "Euis", "Fadilla", "Fani", "Farah", "Fatimah",
    "Fitri", "Fitria", "Gina", "Gita", "Hana", "Hanifah", "Indah", "Intan", "Irma",
    "Kartika", "Kayla", "Khansa", "Laila", "Lestari", "Lia", "Lina", "Maya", "Mega",
    "Melati", "Mila", "Nabila", "Nadia", "Naila", "Nanda", "Nia", "Nisa", "Novita",
    "Nur", "Nurul", "Putri", "Rahma", "Rani", "Ratna", "Rina", "Rini", "Riska",
    "Salma", "Salsabila", "Sari", "Selvi", "Shinta", "Silvi", "Sinta", "Siti",
    "Sri", "Suci", "Syifa", "Tari", "Tiara", "Tika", "Vina", "Widia", "Wulan",
    "Yani", "Yuli", "Zahra", "Zakia",
]

NAMA_BELAKANG = [
    "Pratama", "Saputra", "Saputri", "Ramadhan", "Nugraha", "Wijaya", "Kusuma",
    "Hidayat", "Permana", "Maulana", "Santoso", "Setiawan", "Kurniawan", "Putra",
    "Putri", "Azzahra", "Ramadhani", "Lestari", "Rahmawati", "Puspita", "Wulandari",
    "Suryana", "Gunawan", "Hermawan", "Firmansyah", "Fauziah", "Nurfadilah",
    "Mulyana", "Sopian", "Hidayah", "Sari", "Ningsih", "Utami", "Handayani",
    "Firdaus", "Hakim", "Fauzi", "Syaputra", "Ananda", "Khairunnisa", "Salsabila",
    "Azizah", "Oktaviani", "Febrianti", "Agustina", "Maharani", "Anggraini",
    "Cahyadi", "Nugroho", "Subakti", "Lesmana", "Kurnia", "Supriadi", "Rohman",
]

TEMPAT_LAHIR = [
    "Purwakarta", "Purwakarta", "Purwakarta", "Subang", "Bandung", "Karawang",
    "Bekasi", "Cimahi", "Sumedang",
]

BULAN_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
]

DESA_WANAYASA = [
    "Wanayasa", "Sukadami", "Wanasari", "Babakan", "Taringgul Tonggoh",
    "Taringgul Tengah", "Legokhuni", "Nagrog", "Raharja", "Nangerang",
    "Ciawi", "Cibuntu", "Simpang", "Sumurugul", "Bojong", "Kiarapedes",
]

ASAL_SEKOLAH = [
    "SMPN 1 Wanayasa", "SMPN 1 Wanayasa", "SMPN 2 Wanayasa", "SMPN 3 Wanayasa",
    "SMPN 1 Bojong", "SMPN 2 Bojong", "SMPN 1 Kiarapedes", "SMPN 1 Pondoksalam",
    "SMPN 1 Pasawahan", "MTsN 2 Purwakarta", "MTs Al-Muhajirin", "SMPN 1 Darangdan",
]

PEKERJAAN_AYAH = [
    "Wiraswasta", "Karyawan Swasta", "Petani", "Pedagang", "PNS", "Buruh Harian",
    "Guru", "Sopir", "TNI/Polri", "Pensiunan",
]

PEKERJAAN_IBU = [
    "Ibu Rumah Tangga", "Ibu Rumah Tangga", "Ibu Rumah Tangga", "Pedagang",
    "Wiraswasta", "Guru", "Karyawan Swasta", "PNS", "Penjahit",
]

# Bobot popularitas peminatan (ID 1..6: FISIKA, KIMIA, IPA, IPS, SOSIOLOGI, GEOGRAFI)
PEMINATAN_IDS = [1, 2, 3, 4, 5, 6]
PEMINATAN_WEIGHTS_1 = [14, 12, 28, 22, 13, 11]

SAMPLE_CLASSES = {
    "FISIKA": [("11 FISIKA 1", 36), ("11 FISIKA 2", 36)],
    "KIMIA": [("11 KIMIA 1", 36)],
    "IPA": [("11 IPA 1", 36), ("11 IPA 2", 36), ("11 IPA 3", 36)],
    "IPS": [("11 IPS 1", 36), ("11 IPS 2", 36), ("11 IPS 3", 36)],
    "SOSIOLOGI": [("11 SOSIOLOGI 1", 36), ("11 SOSIOLOGI 2", 36)],
    "GEOGRAFI": [("11 GEOGRAFI 1", 36)],
}


def clamp(val: float, low: float, high: float) -> float:
    return round(max(low, min(high, val)), 2)


def generate_name_and_gender(rng: random.Random):
    is_male = rng.random() < 0.48
    jk = "L" if is_male else "P"
    first = rng.choice(NAMA_DEPAN_L if is_male else NAMA_DEPAN_P)
    last = rng.choice(NAMA_BELAKANG)
    if rng.random() < 0.35:
        mid = rng.choice(NAMA_DEPAN_L if is_male else NAMA_DEPAN_P)
        if mid != first and mid != last:
            return f"{first} {mid} {last}", jk
    return f"{first} {last}", jk


def main():
    parser = argparse.ArgumentParser(
        description="Generate data dummy siswa untuk pengujian Pemetaan Peminatan."
    )
    parser.add_argument(
        "--count",
        type=int,
        default=500,
        help="Jumlah siswa dummy yang akan dibuat (default: 500)",
    )
    parser.add_argument(
        "--belum-isi",
        type=int,
        default=0,
        help="Jumlah siswa dummy yang baru punya akun dan belum mengisi nilai (default: 0)",
    )
    parser.add_argument(
        "--with-kelas",
        action="store_true",
        help="Sekaligus buat contoh 12 kelas (total kuota 432) jika belum ada kelas di TA aktif",
    )
    parser.add_argument(
        "--db-url",
        type=str,
        default=None,
        help="Override DATABASE_URL (misalnya URL Supabase PostgreSQL)",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=2026,
        help="Random seed agar data dummy konsisten (default: 2026)",
    )
    parser.add_argument(
        "--cleanup",
        action="store_true",
        help="Hapus seluruh akun & siswa dummy (NISN awalan 0099) lalu keluar",
    )
    args = parser.parse_args()

    if args.db_url:
        os.environ["DATABASE_URL"] = args.db_url.strip()

    try:
        import main as app_main
        import models
        from database import DATABASE_URL, SessionLocal
        from security import hash_password
    except ModuleNotFoundError as exc:
        print(f"Error: modul tidak ditemukan ({exc}).")
        print("Jika menghubungkan ke Supabase/PostgreSQL, pastikan psycopg[binary] terinstal di .venv:")
        print(r"  .\.venv\Scripts\pip.exe install psycopg[binary]")
        sys.exit(1)

    app_main.ensure_database_initialized()
    db = SessionLocal()

    try:
        masked_url = (
            DATABASE_URL.split("@")[-1] if "@" in DATABASE_URL else DATABASE_URL
        )
        print(f"Database target: {masked_url}")

        if args.cleanup:
            deleted_siswa = (
                db.query(models.Siswa)
                .filter(models.Siswa.nisn.like(f"{DUMMY_NISN_PREFIX}%"))
                .delete(synchronize_session=False)
            )
            deleted_users = (
                db.query(models.User)
                .filter(
                    models.User.role == "siswa",
                    models.User.username.like(f"{DUMMY_NISN_PREFIX}%"),
                )
                .delete(synchronize_session=False)
            )
            db.commit()
            print(
                f"Cleanup selesai: {deleted_siswa} profil siswa & {deleted_users} akun dummy dihapus."
            )
            return

        ta_aktif = (
            db.query(models.TahunAjaran)
            .filter(models.TahunAjaran.is_active.is_(True))
            .first()
        )
        if not ta_aktif:
            raise RuntimeError("Tidak ada Tahun Ajaran aktif di database.")

        print(
            f"Tahun Ajaran aktif: {ta_aktif.nama_tahun_ajaran} (ID: {ta_aktif.id_tahun_ajaran})"
        )

        # Opsional: buat struktur kelas contoh jika diminta & belum ada kelas di TA aktif
        if args.with_kelas:
            existing_kelas = (
                db.query(models.Kelas)
                .filter(models.Kelas.id_tahun_ajaran == ta_aktif.id_tahun_ajaran)
                .count()
            )
            if existing_kelas == 0:
                pem_by_name = {
                    p.nama_peminatan: p
                    for p in db.query(models.Peminatan).all()
                }
                total_kelas_added = 0
                total_kuota_added = 0
                for nama_pem, kelas_items in SAMPLE_CLASSES.items():
                    pem = pem_by_name.get(nama_pem)
                    if not pem:
                        continue
                    pem.kapasitas_total = sum(k[1] for k in kelas_items)
                    for nama_kelas, kuota in kelas_items:
                        db.add(
                            models.Kelas(
                                id_tahun_ajaran=ta_aktif.id_tahun_ajaran,
                                nama_kelas=nama_kelas,
                                id_peminatan=pem.id_peminatan,
                                kuota_kelas=kuota,
                            )
                        )
                        total_kelas_added += 1
                        total_kuota_added += kuota
                db.commit()
                print(
                    f"Struktur kelas contoh dibuat: {total_kelas_added} kelas (total kuota {total_kuota_added} siswa)."
                )
            else:
                print(
                    f"Kelas sudah ada ({existing_kelas} kelas di TA {ta_aktif.nama_tahun_ajaran}), dilewati."
                )

        # Cek NISN dummy yang sudah ada agar aman dijalankan ulang tanpa bentrok
        existing_usernames = {
            row[0]
            for row in db.query(models.User.username)
            .filter(models.User.username.like(f"{DUMMY_NISN_PREFIX}%"))
            .all()
        }

        rng = random.Random(args.seed)
        password_hash_shared = hash_password(DEFAULT_DUMMY_PASSWORD)

        pem_map = {
            p.id_peminatan: p.nama_peminatan
            for p in db.query(models.Peminatan).all()
        }
        dist_p1 = {pid: 0 for pid in PEMINATAN_IDS}
        dist_p2 = {pid: 0 for pid in PEMINATAN_IDS}

        created = 0
        belum_isi_target = max(0, min(args.belum_isi, args.count))
        isi_nilai_limit = args.count - belum_isi_target

        seq = 1
        while created < args.count:
            nisn = f"{DUMMY_NISN_PREFIX}{seq:06d}"
            nis = f"2627{seq:05d}"
            seq += 1
            if nisn in existing_usernames:
                continue

            nama, jenis_kelamin = generate_name_and_gender(rng)
            tempat = rng.choice(TEMPAT_LAHIR)
            hari = rng.randint(1, 28)
            bulan = rng.choice(BULAN_ID)
            tahun = rng.choice([2009, 2010, 2010, 2010, 2011])
            ttl = f"{tempat}, {hari:02d} {bulan} {tahun}"

            desa = rng.choice(DESA_WANAYASA)
            rt = rng.randint(1, 15)
            rw = rng.randint(1, 8)
            alamat = f"Kp. {desa} RT {rt:02d}/RW {rw:02d}, Kec. Wanayasa, Purwakarta"

            nama_ayah = f"{rng.choice(NAMA_DEPAN_L)} {rng.choice(NAMA_BELAKANG)}"
            nama_ibu = f"{rng.choice(NAMA_DEPAN_P)} {rng.choice(NAMA_BELAKANG)}"
            telp_ortu = f"08{rng.choice(['12','13','21','52','57','78','96'])}{rng.randint(10000000, 99999999)}"

            has_wali = rng.random() < 0.15
            nama_wali = (
                f"{rng.choice(NAMA_DEPAN_L)} {rng.choice(NAMA_BELAKANG)}"
                if has_wali
                else None
            )
            kerja_wali = rng.choice(PEKERJAAN_AYAH) if has_wali else None
            alamat_wali = alamat if has_wali else None
            telp_wali = (
                f"08{rng.choice(['12','52','78'])}{rng.randint(10000000, 99999999)}"
                if has_wali
                else None
            )

            sudah_isi = created < isi_nilai_limit
            if sudah_isi:
                # Simulasikan kemampuan akademik berkorelasi natural
                base_skill = rng.gauss(0.0, 1.0)
                raport = clamp(84.0 + base_skill * 5.2 + rng.gauss(0, 2.0), 72.0, 98.5)
                literasi = clamp(112.0 + base_skill * 14.0 + rng.gauss(0, 7.5), 75.0, 148.0)
                numerasi = clamp(110.0 + base_skill * 15.0 + rng.gauss(0, 8.0), 70.0, 148.0)

                p1 = rng.choices(PEMINATAN_IDS, weights=PEMINATAN_WEIGHTS_1, k=1)[0]
                other_ids = [pid for pid in PEMINATAN_IDS if pid != p1]
                other_weights = [
                    PEMINATAN_WEIGHTS_1[PEMINATAN_IDS.index(pid)] for pid in other_ids
                ]
                p2 = rng.choices(other_ids, weights=other_weights, k=1)[0]

                dist_p1[p1] += 1
                dist_p2[p2] += 1
                status_val = "Menunggu Proses Pemetaan"
            else:
                raport = None
                literasi = None
                numerasi = None
                p1 = None
                p2 = None
                status_val = "Belum Mengisi Data"

            user = models.User(
                username=nisn,
                password_hash=password_hash_shared,
                role="siswa",
            )
            db.add(user)
            db.flush()

            siswa = models.Siswa(
                id_user=user.id_user,
                id_tahun_ajaran=ta_aktif.id_tahun_ajaran,
                nisn=nisn,
                nis=nis,
                nama_lengkap=nama,
                jenis_kelamin=jenis_kelamin,
                tempat_tanggal_lahir=ttl,
                alamat_siswa=alamat,
                status_keluarga="Kandung" if rng.random() < 0.94 else "Tiri",
                anak_ke=rng.choices([1, 2, 3, 4], weights=[45, 35, 15, 5], k=1)[0],
                asal_sekolah=rng.choice(ASAL_SEKOLAH),
                nama_ayah=nama_ayah,
                pekerjaan_ayah=rng.choice(PEKERJAAN_AYAH),
                nama_ibu=nama_ibu,
                pekerjaan_ibu=rng.choice(PEKERJAAN_IBU),
                alamat_ortu=alamat,
                no_telp_ortu=telp_ortu,
                nama_wali=nama_wali,
                pekerjaan_wali=kerja_wali,
                alamat_wali=alamat_wali,
                no_telp_wali=telp_wali,
                nilai_raport=raport,
                nilai_literasi=literasi,
                nilai_numerasi=numerasi,
                id_angket_pilihan=p1,
                id_angket_pilihan_2=p2,
                skor_spk=0.0,
                status_validasi_nilai=status_val,
            )
            db.add(siswa)
            created += 1

            # Commit per 100 baris agar cepat & hemat memori di PostgreSQL/Supabase
            if created % 100 == 0:
                db.commit()

        db.commit()

        print(f"\nBerhasil menambahkan {created} data dummy siswa!")
        print(f"  - Sudah isi nilai & pilihan 1/2 : {isi_nilai_limit} siswa")
        print(f"  - Belum isi nilai               : {belum_isi_target} siswa")
        print(f"  - Contoh login siswa dummy      : NISN {DUMMY_NISN_PREFIX}000001 / password: {DEFAULT_DUMMY_PASSWORD}")
        print("\nDistribusi Peminatan (Pilihan 1 | Pilihan 2):")
        for pid in PEMINATAN_IDS:
            print(
                f"  - {pem_map.get(pid, pid):<10}: Pilihan 1 = {dist_p1[pid]:>3} | Pilihan 2 = {dist_p2[pid]:>3}"
            )
    finally:
        db.close()


if __name__ == "__main__":
    main()
