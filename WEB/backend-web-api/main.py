from contextlib import asynccontextmanager
import io
import os
import re
import threading
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

import models
import schemas
from database import SessionLocal, engine, get_db as _raw_get_db
from security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
    verify_password,
)
from seed import seed_initial_data

_init_lock = threading.Lock()
_db_initialized = False


def _ensure_schema_migrations() -> None:
    """Tambahkan kolom baru secara otomatis ke tabel eksisting (SQLite & Supabase PostgreSQL)."""
    inspector = inspect(engine)
    if "tb_siswa" in inspector.get_table_names():
        existing_cols = {col["name"] for col in inspector.get_columns("tb_siswa")}
        with engine.begin() as conn:
            if "id_angket_pilihan_2" not in existing_cols:
                conn.execute(
                    text(
                        "ALTER TABLE tb_siswa ADD COLUMN id_angket_pilihan_2 INTEGER "
                        "REFERENCES tb_peminatan(id_peminatan)"
                    )
                )
            if "nis" not in existing_cols:
                conn.execute(text("ALTER TABLE tb_siswa ADD COLUMN nis VARCHAR(32)"))
            if "jenis_kelamin" not in existing_cols:
                conn.execute(
                    text("ALTER TABLE tb_siswa ADD COLUMN jenis_kelamin VARCHAR(16)")
                )


def _normalize_jenis_kelamin(raw: Optional[str]) -> Optional[str]:
    if not raw or not raw.strip():
        return None
    val = raw.strip().upper()
    if val in {"L", "LAKI-LAKI", "LAKI LAKI", "PRIA", "MALE"}:
        return "L"
    if val in {"P", "PEREMPUAN", "WANITA", "FEMALE"}:
        return "P"
    raise HTTPException(
        status_code=400,
        detail="Jenis kelamin harus dipilih L (Laki-laki) atau P (Perempuan).",
    )


def ensure_database_initialized() -> None:
    """Pastikan tabel, migrasi kolom, & seed awal selalu siap (lokal maupun Vercel serverless)."""
    global _db_initialized
    if _db_initialized:
        return
    with _init_lock:
        if _db_initialized:
            return
        models.Base.metadata.create_all(bind=engine)
        _ensure_schema_migrations()
        db = SessionLocal()
        try:
            seed_initial_data(db)
        finally:
            db.close()
        _db_initialized = True


def get_db():
    ensure_database_initialized()
    yield from _raw_get_db()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_database_initialized()
    yield


app = FastAPI(
    title="API Website Pemetaan Peminatan SMAN 1 Wanayasa (Multi-Tahun Ajaran)",
    version="2.1.0",
    lifespan=lifespan,
)

raw_origins = os.getenv("CORS_ORIGINS", "*")
allowed_origins = [
    o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()
]

class StripApiPrefixMiddleware:
    """Mendukung akses baik via /api/... (Vercel 1-project & Vite proxy) maupun /... (langsung)."""

    def __init__(self, asgi_app):
        self.asgi_app = asgi_app

    async def __call__(self, scope, receive, send):
        if scope.get("type") == "http":
            path = scope.get("path", "")
            if path == "/api" or path.startswith("/api/"):
                new_path = path[4:] or "/"
                scope = dict(scope)
                scope["path"] = new_path
                scope["raw_path"] = new_path.encode("ascii")
                scope["root_path"] = "/api"
        await self.asgi_app(scope, receive, send)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if "*" in allowed_origins else allowed_origins,
    allow_credentials=False if "*" in allowed_origins else True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def _ensure_db_middleware(request, call_next):
    ensure_database_initialized()
    return await call_next(request)


# Terluar: strip prefix /api sebelum middleware lain dan router
app.add_middleware(StripApiPrefixMiddleware)


def _get_active_tahun_ajaran(db: Session) -> models.TahunAjaran:
    ta = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.is_active.is_(True))
        .first()
    )
    if not ta:
        ta = (
            db.query(models.TahunAjaran)
            .order_by(models.TahunAjaran.id_tahun_ajaran.desc())
            .first()
        )
    if not ta:
        raise HTTPException(
            status_code=500,
            detail="Belum ada Tahun Ajaran terdaftar di sistem.",
        )
    return ta


def _resolve_tahun_ajaran(
    db: Session, tahun_ajaran_id: Optional[int] = None
) -> models.TahunAjaran:
    if tahun_ajaran_id is None:
        return _get_active_tahun_ajaran(db)
    ta = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.id_tahun_ajaran == tahun_ajaran_id)
        .first()
    )
    if not ta:
        raise HTTPException(
            status_code=404, detail="Tahun ajaran tidak ditemukan."
        )
    return ta


def _serialize_siswa(s: models.Siswa) -> dict:
    ta = s.tahun_ajaran
    return {
        "id_siswa": s.id_siswa,
        "id_tahun_ajaran": s.id_tahun_ajaran,
        "nama_tahun_ajaran": ta.nama_tahun_ajaran if ta else None,
        "is_tahun_aktif": bool(ta.is_active) if ta else False,
        "nisn": s.nisn,
        "nis": s.nis,
        "nama_lengkap": s.nama_lengkap,
        "jenis_kelamin": s.jenis_kelamin,
        "tempat_tanggal_lahir": s.tempat_tanggal_lahir,
        "alamat_siswa": s.alamat_siswa,
        "status_keluarga": s.status_keluarga,
        "anak_ke": s.anak_ke,
        "asal_sekolah": s.asal_sekolah,
        "nama_ayah": s.nama_ayah,
        "pekerjaan_ayah": s.pekerjaan_ayah,
        "nama_ibu": s.nama_ibu,
        "pekerjaan_ibu": s.pekerjaan_ibu,
        "alamat_ortu": s.alamat_ortu,
        "no_telp_ortu": s.no_telp_ortu,
        "nama_wali": s.nama_wali,
        "pekerjaan_wali": s.pekerjaan_wali,
        "alamat_wali": s.alamat_wali,
        "no_telp_wali": s.no_telp_wali,
        "nilai_raport": s.nilai_raport,
        "nilai_literasi": s.nilai_literasi,
        "nilai_numerasi": s.nilai_numerasi,
        "id_angket_pilihan": s.id_angket_pilihan,
        "id_angket_pilihan_2": s.id_angket_pilihan_2,
        "skor_spk": s.skor_spk,
        "status_validasi_nilai": s.status_validasi_nilai,
        "id_kelas_diterima": s.id_kelas_diterima,
    }


def _serialize_tahun_ajaran_summary(db: Session, ta: models.TahunAjaran) -> dict:
    kelas_list = (
        db.query(models.Kelas)
        .filter(models.Kelas.id_tahun_ajaran == ta.id_tahun_ajaran)
        .all()
    )
    jumlah_siswa = (
        db.query(models.Siswa)
        .filter(models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran)
        .count()
    )
    jumlah_sudah_isi_nilai = (
        db.query(models.Siswa)
        .filter(
            models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran,
            models.Siswa.nilai_raport.isnot(None),
            models.Siswa.nilai_literasi.isnot(None),
            models.Siswa.nilai_numerasi.isnot(None),
        )
        .count()
    )
    jumlah_diterima = (
        db.query(models.Siswa)
        .filter(
            models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran,
            models.Siswa.id_kelas_diterima.isnot(None),
        )
        .count()
    )
    jumlah_ditolak = (
        db.query(models.Siswa)
        .filter(
            models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran,
            models.Siswa.status_validasi_nilai.contains("DITOLAK"),
        )
        .count()
    )
    return {
        "id_tahun_ajaran": ta.id_tahun_ajaran,
        "nama_tahun_ajaran": ta.nama_tahun_ajaran,
        "is_active": ta.is_active,
        "created_at": ta.created_at.isoformat() if ta.created_at else None,
        "jumlah_siswa": jumlah_siswa,
        "jumlah_sudah_isi_nilai": jumlah_sudah_isi_nilai,
        "jumlah_kelas": len(kelas_list),
        "jumlah_diterima": jumlah_diterima,
        "jumlah_ditolak": jumlah_ditolak,
        "total_kuota": sum(k.kuota_kelas for k in kelas_list),
    }


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Backend Website Pemetaan Peminatan SMAN 1 Wanayasa (Multi-Tahun Ajaran)",
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/peminatan/")
def get_daftar_peminatan(db: Session = Depends(get_db)):
    items = (
        db.query(models.Peminatan)
        .order_by(models.Peminatan.id_peminatan.asc())
        .all()
    )
    return [
        {
            "id_peminatan": p.id_peminatan,
            "nama_peminatan": p.nama_peminatan,
            "kapasitas_total": p.kapasitas_total,
        }
        for p in items
    ]


# ==========================================
# MANAJEMEN TAHUN AJARAN & HISTORI
# ==========================================


@app.get("/tahun-ajaran/aktif")
def get_tahun_ajaran_aktif(db: Session = Depends(get_db)):
    ta = _get_active_tahun_ajaran(db)
    return {
        "id_tahun_ajaran": ta.id_tahun_ajaran,
        "nama_tahun_ajaran": ta.nama_tahun_ajaran,
        "is_active": ta.is_active,
    }


@app.get("/tahun-ajaran/")
def get_semua_tahun_ajaran(
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    semua = (
        db.query(models.TahunAjaran)
        .order_by(models.TahunAjaran.id_tahun_ajaran.desc())
        .all()
    )
    return [_serialize_tahun_ajaran_summary(db, ta) for ta in semua]


@app.post("/tahun-ajaran/", status_code=status.HTTP_201_CREATED)
def buat_tahun_ajaran_baru(
    data: schemas.BuatTahunAjaranRequest,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    nama_clean = data.nama_tahun_ajaran.strip()
    if not nama_clean:
        raise HTTPException(
            status_code=400, detail="Nama tahun ajaran tidak boleh kosong."
        )

    duplikat = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.nama_tahun_ajaran.ilike(nama_clean))
        .first()
    )
    if duplikat:
        raise HTTPException(
            status_code=400,
            detail=f"Tahun ajaran '{nama_clean}' sudah ada di database!",
        )

    # Simpan referensi tahun ajaran aktif sebelumnya untuk opsi salin struktur kelas
    ta_sebelumnya = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.is_active.is_(True))
        .first()
    )

    # Arsipkan tahun ajaran sebelumnya (data tetap tersimpan utuh!)
    db.query(models.TahunAjaran).update(
        {"is_active": False}, synchronize_session=False
    )

    ta_baru = models.TahunAjaran(
        nama_tahun_ajaran=nama_clean,
        is_active=True,
    )
    db.add(ta_baru)
    db.flush()

    kelas_disalin = 0
    if data.salin_struktur_kelas and ta_sebelumnya:
        kelas_lama = (
            db.query(models.Kelas)
            .filter(models.Kelas.id_tahun_ajaran == ta_sebelumnya.id_tahun_ajaran)
            .order_by(models.Kelas.id_kelas.asc())
            .all()
        )
        for kl in kelas_lama:
            db.add(
                models.Kelas(
                    id_tahun_ajaran=ta_baru.id_tahun_ajaran,
                    nama_kelas=kl.nama_kelas,
                    id_peminatan=kl.id_peminatan,
                    kuota_kelas=kl.kuota_kelas,
                )
            )
            kelas_disalin += 1

    db.commit()
    db.refresh(ta_baru)

    pesan_salin = (
        f" ({kelas_disalin} struktur kelas disalin dari {ta_sebelumnya.nama_tahun_ajaran})"
        if kelas_disalin > 0 and ta_sebelumnya
        else ""
    )
    return {
        "status": "Sukses",
        "pesan": f"Tahun ajaran baru {ta_baru.nama_tahun_ajaran} berhasil dibuat dan diaktifkan{pesan_salin}. Histori tahun sebelumnya tetap tersimpan aman!",
        "tahun_ajaran": _serialize_tahun_ajaran_summary(db, ta_baru),
    }


@app.put("/tahun-ajaran/{id_tahun_ajaran}/aktifkan")
def aktifkan_tahun_ajaran(
    id_tahun_ajaran: int,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.id_tahun_ajaran == id_tahun_ajaran)
        .first()
    )
    if not target:
        raise HTTPException(
            status_code=404, detail="Tahun ajaran tidak ditemukan."
        )

    db.query(models.TahunAjaran).update(
        {"is_active": False}, synchronize_session=False
    )
    target.is_active = True
    db.commit()
    db.refresh(target)

    return {
        "status": "Sukses",
        "pesan": f"Tahun ajaran {target.nama_tahun_ajaran} sekarang menjadi tahun ajaran aktif.",
        "tahun_ajaran": _serialize_tahun_ajaran_summary(db, target),
    }


def _delete_siswa_users_by_ids(db: Session, user_ids: List[int]) -> int:
    """Hapus akun login siswa (role == 'siswa') secara batch agar aman untuk data besar."""
    if not user_ids:
        return 0
    total_deleted = 0
    for i in range(0, len(user_ids), 500):
        chunk = user_ids[i : i + 500]
        total_deleted += (
            db.query(models.User)
            .filter(models.User.id_user.in_(chunk), models.User.role == "siswa")
            .delete(synchronize_session=False)
        )
    return total_deleted


@app.post("/tahun-ajaran/{id_tahun_ajaran}/reset")
def reset_tahun_ajaran(
    id_tahun_ajaran: int,
    data: schemas.ResetTahunAjaranRequest,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.id_tahun_ajaran == id_tahun_ajaran)
        .first()
    )
    if not target:
        raise HTTPException(
            status_code=404, detail="Tahun ajaran tidak ditemukan."
        )

    siswa_rows = (
        db.query(models.Siswa.id_user)
        .filter(models.Siswa.id_tahun_ajaran == target.id_tahun_ajaran)
        .all()
    )
    user_ids = [row[0] for row in siswa_rows]

    jumlah_siswa_dihapus = (
        db.query(models.Siswa)
        .filter(models.Siswa.id_tahun_ajaran == target.id_tahun_ajaran)
        .delete(synchronize_session=False)
    )
    jumlah_akun_dihapus = _delete_siswa_users_by_ids(db, user_ids)

    jumlah_kelas_dihapus = 0
    if data.hapus_kelas:
        jumlah_kelas_dihapus = (
            db.query(models.Kelas)
            .filter(models.Kelas.id_tahun_ajaran == target.id_tahun_ajaran)
            .delete(synchronize_session=False)
        )
        if target.is_active:
            db.query(models.Peminatan).update(
                {"kapasitas_total": 0}, synchronize_session=False
            )

    db.commit()
    db.refresh(target)

    detail_kelas = (
        f" dan {jumlah_kelas_dihapus} kelas"
        if data.hapus_kelas
        else " (struktur kelas & kuota tetap dipertahankan)"
    )
    return {
        "status": "Sukses",
        "pesan": f"Tahun ajaran {target.nama_tahun_ajaran} berhasil direset: {jumlah_siswa_dihapus} data & akun siswa{detail_kelas} telah dibersihkan.",
        "jumlah_siswa_dihapus": jumlah_siswa_dihapus,
        "jumlah_akun_dihapus": jumlah_akun_dihapus,
        "jumlah_kelas_dihapus": jumlah_kelas_dihapus,
        "tahun_ajaran": _serialize_tahun_ajaran_summary(db, target),
    }


@app.delete("/tahun-ajaran/{id_tahun_ajaran}")
def hapus_tahun_ajaran(
    id_tahun_ajaran: int,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = (
        db.query(models.TahunAjaran)
        .filter(models.TahunAjaran.id_tahun_ajaran == id_tahun_ajaran)
        .first()
    )
    if not target:
        raise HTTPException(
            status_code=404, detail="Tahun ajaran tidak ditemukan."
        )
    if target.is_active:
        raise HTTPException(
            status_code=400,
            detail="Tahun ajaran yang sedang aktif tidak dapat dihapus. Gunakan fitur Reset Tahun Ajaran atau aktifkan tahun ajaran lain terlebih dahulu.",
        )

    nama_ta = target.nama_tahun_ajaran
    siswa_rows = (
        db.query(models.Siswa.id_user)
        .filter(models.Siswa.id_tahun_ajaran == target.id_tahun_ajaran)
        .all()
    )
    user_ids = [row[0] for row in siswa_rows]
    jumlah_siswa = len(user_ids)

    db.delete(target)
    db.flush()
    _delete_siswa_users_by_ids(db, user_ids)
    db.commit()

    return {
        "status": "Sukses",
        "pesan": f"Arsip Tahun Ajaran {nama_ta} beserta {jumlah_siswa} data & akun siswa berhasil dihapus permanen.",
    }


# ==========================================
# AUTENTIKASI
# ==========================================


@app.post("/register/", status_code=status.HTTP_201_CREATED)
def register_siswa(data: schemas.PendaftaranSiswa, db: Session = Depends(get_db)):
    nisn_clean = data.nisn.strip()
    password_plain = data.password.strip()
    nama_clean = data.nama_lengkap.strip()

    if not nisn_clean or not password_plain or not nama_clean:
        raise HTTPException(status_code=400, detail="Semua kolom wajib diisi.")

    cek_user = (
        db.query(models.User).filter(models.User.username == nisn_clean).first()
    )
    if cek_user:
        raise HTTPException(status_code=400, detail="NISN sudah terdaftar!")

    ta_aktif = _get_active_tahun_ajaran(db)

    db_user = models.User(
        username=nisn_clean,
        password_hash=hash_password(password_plain),
        role="siswa",
    )
    db.add(db_user)
    db.flush()

    db_siswa = models.Siswa(
        id_user=db_user.id_user,
        id_tahun_ajaran=ta_aktif.id_tahun_ajaran,
        nisn=nisn_clean,
        nama_lengkap=nama_clean,
        status_validasi_nilai="Belum Mengisi Data",
    )
    db.add(db_siswa)
    db.commit()

    return {
        "status": "Sukses",
        "pesan": f"Registrasi berhasil untuk Tahun Ajaran {ta_aktif.nama_tahun_ajaran}! Silakan masuk.",
        "nisn": nisn_clean,
    }


@app.post("/login/")
def login_user(data: schemas.LoginUser, db: Session = Depends(get_db)):
    nisn_clean = data.nisn.strip()
    password_plain = data.password.strip()

    user = db.query(models.User).filter(models.User.username == nisn_clean).first()
    if not user or not verify_password(password_plain, user.password_hash):
        raise HTTPException(status_code=401, detail="NISN/Username atau password salah!")

    token = create_access_token(username=user.username, role=user.role)

    return {
        "status": "Sukses",
        "pesan": "Login berhasil!",
        "role": user.role,
        "nisn": user.username,
        "access_token": token,
        "token_type": "bearer",
    }


# ==========================================
# PORTAL SISWA
# ==========================================


@app.get("/profil-siswa/{nisn}")
def profil_siswa(
    nisn: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "admin" and current_user.username != nisn:
        raise HTTPException(
            status_code=403,
            detail="Anda tidak memiliki izin melihat profil siswa lain.",
        )

    siswa = db.query(models.Siswa).filter(models.Siswa.nisn == nisn).first()
    if not siswa:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan!")
    return _serialize_siswa(siswa)


@app.put("/update-profil/")
def update_profil_siswa(
    data: schemas.UpdateProfil,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "admin" and current_user.username != data.nisn:
        raise HTTPException(
            status_code=403,
            detail="Anda hanya dapat mengubah profil milik sendiri.",
        )

    siswa = db.query(models.Siswa).filter(models.Siswa.nisn == data.nisn).first()
    if not siswa:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan!")

    if siswa.tahun_ajaran and not siswa.tahun_ajaran.is_active:
        raise HTTPException(
            status_code=400,
            detail=f"Data Tahun Ajaran {siswa.tahun_ajaran.nama_tahun_ajaran} sudah diarsipkan dan bersifat hanya baca.",
        )

    siswa.nis = (data.nis or "").strip() or None
    siswa.jenis_kelamin = _normalize_jenis_kelamin(data.jenis_kelamin)
    siswa.tempat_tanggal_lahir = data.tempat_tanggal_lahir
    siswa.alamat_siswa = data.alamat_siswa
    siswa.status_keluarga = data.status_keluarga
    siswa.anak_ke = data.anak_ke
    siswa.asal_sekolah = data.asal_sekolah
    siswa.nama_ayah = data.nama_ayah
    siswa.pekerjaan_ayah = data.pekerjaan_ayah
    siswa.nama_ibu = data.nama_ibu
    siswa.pekerjaan_ibu = data.pekerjaan_ibu
    siswa.alamat_ortu = data.alamat_ortu
    siswa.no_telp_ortu = data.no_telp_ortu
    siswa.nama_wali = data.nama_wali
    siswa.pekerjaan_wali = data.pekerjaan_wali
    siswa.no_telp_wali = data.no_telp_wali
    siswa.alamat_wali = data.alamat_wali

    db.commit()
    return {"status": "Sukses", "pesan": "Profil berhasil diperbarui!"}


@app.put("/update-nilai/")
def update_nilai_siswa(
    data: schemas.UpdateNilai,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "admin" and current_user.username != data.nisn:
        raise HTTPException(
            status_code=403,
            detail="Anda hanya dapat mengisi nilai milik sendiri.",
        )

    siswa = db.query(models.Siswa).filter(models.Siswa.nisn == data.nisn).first()
    if not siswa:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan!")

    if siswa.tahun_ajaran and not siswa.tahun_ajaran.is_active:
        raise HTTPException(
            status_code=400,
            detail=f"Data Tahun Ajaran {siswa.tahun_ajaran.nama_tahun_ajaran} sudah diarsipkan dan tidak dapat diubah.",
        )

    if siswa.nilai_raport is not None and siswa.nilai_raport > 0:
        raise HTTPException(
            status_code=400,
            detail="Data sudah terkunci! Hubungi Admin untuk mengubah data.",
        )

    peminatan_1 = (
        db.query(models.Peminatan)
        .filter(models.Peminatan.id_peminatan == data.id_angket_pilihan)
        .first()
    )
    if not peminatan_1:
        raise HTTPException(
            status_code=400, detail="Pilihan peminatan 1 tidak valid."
        )

    if data.id_angket_pilihan_2 is not None:
        if data.id_angket_pilihan_2 == data.id_angket_pilihan:
            raise HTTPException(
                status_code=400,
                detail="Pilihan peminatan 2 tidak boleh sama dengan Pilihan peminatan 1.",
            )
        peminatan_2 = (
            db.query(models.Peminatan)
            .filter(models.Peminatan.id_peminatan == data.id_angket_pilihan_2)
            .first()
        )
        if not peminatan_2:
            raise HTTPException(
                status_code=400, detail="Pilihan peminatan 2 tidak valid."
            )

    siswa.nilai_raport = round(data.nilai_raport, 2)
    siswa.nilai_literasi = round(data.nilai_literasi, 2)
    siswa.nilai_numerasi = round(data.nilai_numerasi, 2)
    siswa.id_angket_pilihan = data.id_angket_pilihan
    siswa.id_angket_pilihan_2 = data.id_angket_pilihan_2
    siswa.status_validasi_nilai = "Menunggu Proses Pemetaan"
    db.commit()

    return {"status": "Sukses", "pesan": "Data akademik berhasil disimpan!"}


# ==========================================
# PORTAL ADMIN (MULTI-TAHUN AJARAN)
# ==========================================


@app.put("/buka-kunci-nilai/{nisn}")
def buka_kunci_nilai(
    nisn: str,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    siswa = db.query(models.Siswa).filter(models.Siswa.nisn == nisn).first()
    if not siswa:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan!")

    if siswa.tahun_ajaran and not siswa.tahun_ajaran.is_active:
        raise HTTPException(
            status_code=400,
            detail=f"Siswa berasal dari arsip Tahun Ajaran {siswa.tahun_ajaran.nama_tahun_ajaran}. Aktifkan tahun ajaran tersebut terlebih dahulu jika ingin mengubah data.",
        )

    siswa.nilai_raport = None
    siswa.nilai_literasi = None
    siswa.nilai_numerasi = None
    siswa.id_angket_pilihan = None
    siswa.id_angket_pilihan_2 = None
    siswa.status_validasi_nilai = "Belum Mengisi Data"
    siswa.skor_spk = 0.0
    siswa.id_kelas_diterima = None

    db.commit()
    return {
        "status": "Sukses",
        "pesan": f"Akses input nilai untuk {siswa.nama_lengkap} telah dibuka!",
    }


@app.put("/reset-password-siswa/{nisn}")
def reset_password_siswa(
    nisn: str,
    data: schemas.ResetPasswordSiswaRequest,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    password_clean = data.password_baru.strip()
    if len(password_clean) < 4:
        raise HTTPException(
            status_code=400, detail="Password baru minimal 4 karakter."
        )

    siswa = db.query(models.Siswa).filter(models.Siswa.nisn == nisn).first()
    if not siswa:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan!")

    user = (
        db.query(models.User)
        .filter(models.User.id_user == siswa.id_user, models.User.role == "siswa")
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="Akun login siswa tidak ditemukan!")

    user.password_hash = hash_password(password_clean)
    db.commit()
    return {
        "status": "Sukses",
        "pesan": f"Password untuk {siswa.nama_lengkap} ({siswa.nisn}) berhasil diperbarui!",
    }


@app.delete("/hapus-siswa/{nisn}")
def hapus_siswa(
    nisn: str,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    siswa = db.query(models.Siswa).filter(models.Siswa.nisn == nisn).first()
    if not siswa:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan!")

    user = (
        db.query(models.User)
        .filter(models.User.id_user == siswa.id_user)
        .first()
    )
    if user and user.role == "admin":
        raise HTTPException(
            status_code=400, detail="Akun Administrator tidak dapat dihapus."
        )

    nama_siswa = siswa.nama_lengkap
    nisn_siswa = siswa.nisn

    db.delete(siswa)
    db.flush()
    if user:
        db.delete(user)
    db.commit()

    return {
        "status": "Sukses",
        "pesan": f"Akun dan seluruh data siswa {nama_siswa} ({nisn_siswa}) berhasil dihapus permanen.",
    }


@app.post("/setup-peminatan/")
def setup_peminatan(
    data: schemas.InputPeminatan,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ta_aktif = _get_active_tahun_ajaran(db)
    nama_pem_upper = data.nama_peminatan.strip().upper()
    total_kuota = sum(k.kuota_kelas for k in data.daftar_kelas)

    # Validasi nama kelas unik di dalam request
    nama_kelas_set = set()
    for k in data.daftar_kelas:
        clean_name = k.nama_kelas.strip()
        if clean_name.lower() in nama_kelas_set:
            raise HTTPException(
                status_code=400,
                detail=f"Nama kelas '{clean_name}' duplikat dalam daftar.",
            )
        nama_kelas_set.add(clean_name.lower())

    jurusan = (
        db.query(models.Peminatan)
        .filter(models.Peminatan.nama_peminatan == nama_pem_upper)
        .first()
    )
    if not jurusan:
        jurusan = models.Peminatan(
            nama_peminatan=nama_pem_upper, kapasitas_total=total_kuota
        )
        db.add(jurusan)
        db.flush()
    else:
        jurusan.kapasitas_total = total_kuota

    # Cek bentrok nama kelas dengan jurusan lain pada TAHUN AJARAN AKTIF saja
    kelas_lama_ids = [
        kl.id_kelas
        for kl in db.query(models.Kelas)
        .filter(
            models.Kelas.id_tahun_ajaran == ta_aktif.id_tahun_ajaran,
            models.Kelas.id_peminatan == jurusan.id_peminatan,
        )
        .all()
    ]
    for k in data.daftar_kelas:
        clean_name = k.nama_kelas.strip()
        bentrok = (
            db.query(models.Kelas)
            .filter(
                models.Kelas.id_tahun_ajaran == ta_aktif.id_tahun_ajaran,
                models.Kelas.nama_kelas == clean_name,
                models.Kelas.id_peminatan != jurusan.id_peminatan,
            )
            .first()
        )
        if bentrok:
            raise HTTPException(
                status_code=400,
                detail=f"Nama kelas '{clean_name}' sudah digunakan jurusan lain di Tahun Ajaran {ta_aktif.nama_tahun_ajaran}.",
            )

    # Lepas penempatan siswa & hapus kelas lama HANYA untuk Tahun Ajaran aktif
    if kelas_lama_ids:
        db.query(models.Siswa).filter(
            models.Siswa.id_kelas_diterima.in_(kelas_lama_ids)
        ).update(
            {
                "id_kelas_diterima": None,
                "status_validasi_nilai": "Menunggu Proses Pemetaan",
            },
            synchronize_session=False,
        )
        db.query(models.Kelas).filter(
            models.Kelas.id_kelas.in_(kelas_lama_ids)
        ).delete(synchronize_session=False)
        db.flush()

    for kelas in data.daftar_kelas:
        db.add(
            models.Kelas(
                id_tahun_ajaran=ta_aktif.id_tahun_ajaran,
                nama_kelas=kelas.nama_kelas.strip(),
                id_peminatan=jurusan.id_peminatan,
                kuota_kelas=kelas.kuota_kelas,
            )
        )

    db.commit()
    return {
        "status": "Sukses",
        "pesan": f"Jurusan {jurusan.nama_peminatan} ({ta_aktif.nama_tahun_ajaran}) dengan total kuota {total_kuota} berhasil diatur!",
    }


@app.post("/eksekusi-penjurusan-global/")
def eksekusi_penjurusan_global(
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ta_aktif = _get_active_tahun_ajaran(db)

    semua_siswa = (
        db.query(models.Siswa)
        .filter(
            models.Siswa.id_tahun_ajaran == ta_aktif.id_tahun_ajaran,
            models.Siswa.nilai_raport.isnot(None),
            models.Siswa.nilai_literasi.isnot(None),
            models.Siswa.nilai_numerasi.isnot(None),
        )
        .all()
    )

    if not semua_siswa:
        raise HTTPException(
            status_code=400,
            detail=f"Belum ada siswa pada Tahun Ajaran {ta_aktif.nama_tahun_ajaran} yang mengisi nilai akademik.",
        )

    # 1. Normalisasi nilai maksimal pada Tahun Ajaran aktif
    max_raport = max(s.nilai_raport for s in semua_siswa)
    max_literasi = max(s.nilai_literasi for s in semua_siswa)
    max_numerasi = max(s.nilai_numerasi for s in semua_siswa)

    # 2. Hitung Skor SPK (SAW): Nilai Rapor 50%, Literasi 25%, Numerasi 25%
    # (Peminatan tidak lagi masuk bobot skor, melainkan menjadi filter penjurusan Pilihan 1 & 2)
    for s in semua_siswa:
        r_raport = s.nilai_raport / max_raport if max_raport > 0 else 0.0
        r_literasi = s.nilai_literasi / max_literasi if max_literasi > 0 else 0.0
        r_numerasi = s.nilai_numerasi / max_numerasi if max_numerasi > 0 else 0.0

        s.skor_spk = (
            (0.50 * r_raport)
            + (0.25 * r_literasi)
            + (0.25 * r_numerasi)
        )
        s.id_kelas_diterima = None
        s.status_validasi_nilai = "Menunggu Proses Pemetaan"

    # 3. Urutkan dari skor tertinggi ke terendah (tie-breaker: raport, literasi, numerasi)
    siswa_sorted = sorted(
        semua_siswa,
        key=lambda x: (
            x.skor_spk,
            x.nilai_raport or 0.0,
            x.nilai_literasi or 0.0,
            x.nilai_numerasi or 0.0,
        ),
        reverse=True,
    )

    # 4. Siapkan keranjang kuota kelas HANYA untuk Tahun Ajaran aktif
    semua_kelas = (
        db.query(models.Kelas)
        .filter(models.Kelas.id_tahun_ajaran == ta_aktif.id_tahun_ajaran)
        .order_by(models.Kelas.id_kelas.asc())
        .all()
    )
    sisa_kuota = {
        k.id_kelas: {
            "nama": k.nama_kelas,
            "sisa": k.kuota_kelas,
            "id_pem": k.id_peminatan,
        }
        for k in semua_kelas
    }
    pem_map = {
        p.id_peminatan: p.nama_peminatan for p in db.query(models.Peminatan).all()
    }

    def _cari_kelas_tersedia(id_peminatan: Optional[int]) -> Optional[int]:
        if not id_peminatan:
            return None
        for k_id, k_info in sisa_kuota.items():
            if k_info["id_pem"] == id_peminatan and k_info["sisa"] > 0:
                return k_id
        return None

    semua_diterima = []
    belum_tertampung = []
    diterima_pilihan_1 = 0
    diterima_pilihan_2 = 0
    total_ditolak = 0

    # 5A. TAHAP 1 — Filter berdasarkan Pilihan Peminatan 1 (prioritas utama per jurusan)
    for s in siswa_sorted:
        if not s.id_angket_pilihan and not s.id_angket_pilihan_2:
            s.status_validasi_nilai = "DITOLAK (TIDAK MEMILIH JURUSAN)"
            total_ditolak += 1
            continue

        kelas_terpilih = _cari_kelas_tersedia(s.id_angket_pilihan)
        if kelas_terpilih is not None:
            nama_kelas = sisa_kuota[kelas_terpilih]["nama"]
            s.id_kelas_diterima = kelas_terpilih
            s.status_validasi_nilai = f"DITERIMA DI {nama_kelas} (PILIHAN 1)"
            sisa_kuota[kelas_terpilih]["sisa"] -= 1
            diterima_pilihan_1 += 1
            semua_diterima.append(
                {
                    "nama": s.nama_lengkap,
                    "kelas": nama_kelas,
                    "skor_akhir": round(s.skor_spk, 4),
                    "jalur_pilihan": "Pilihan 1",
                }
            )
        else:
            belum_tertampung.append(s)

    # 5B. TAHAP 2 — Filter berdasarkan Pilihan Peminatan 2 pada sisa kuota kelas
    for s in belum_tertampung:
        kelas_terpilih = _cari_kelas_tersedia(s.id_angket_pilihan_2)
        if kelas_terpilih is not None:
            nama_kelas = sisa_kuota[kelas_terpilih]["nama"]
            s.id_kelas_diterima = kelas_terpilih
            s.status_validasi_nilai = f"DITERIMA DI {nama_kelas} (PILIHAN 2)"
            sisa_kuota[kelas_terpilih]["sisa"] -= 1
            diterima_pilihan_2 += 1
            semua_diterima.append(
                {
                    "nama": s.nama_lengkap,
                    "kelas": nama_kelas,
                    "skor_akhir": round(s.skor_spk, 4),
                    "jalur_pilihan": "Pilihan 2",
                }
            )
        else:
            nama_p1 = pem_map.get(s.id_angket_pilihan, "JURUSAN")
            if s.id_angket_pilihan_2:
                nama_p2 = pem_map.get(s.id_angket_pilihan_2, "JURUSAN")
                s.status_validasi_nilai = (
                    f"DITOLAK DARI {nama_p1} & {nama_p2} (KUOTA PENUH)"
                )
            else:
                s.status_validasi_nilai = f"DITOLAK DARI {nama_p1} (KUOTA PENUH)"
            total_ditolak += 1

    # Urutkan ringkasan top 20 berdasarkan skor akhir tertinggi
    hasil_diterima = sorted(
        semua_diterima, key=lambda item: item["skor_akhir"], reverse=True
    )[:20]

    db.commit()
    return {
        "status": "Sukses",
        "jurusan": f"Distribusi Massal — Tahun Ajaran {ta_aktif.nama_tahun_ajaran}",
        "kuota_tersedia": sum(k["sisa"] for k in sisa_kuota.values()),
        "diterima_pilihan_1": diterima_pilihan_1,
        "diterima_pilihan_2": diterima_pilihan_2,
        "total_ditolak": total_ditolak,
        "siswa_diterima": hasil_diterima,
    }


@app.get("/daftar-kelas/")
def get_daftar_kelas(
    tahun_ajaran_id: Optional[int] = None,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ta = _resolve_tahun_ajaran(db, tahun_ajaran_id)
    semua_kelas = (
        db.query(models.Kelas)
        .filter(models.Kelas.id_tahun_ajaran == ta.id_tahun_ajaran)
        .order_by(models.Kelas.id_kelas.asc())
        .all()
    )
    pem_map = {
        p.id_peminatan: p.nama_peminatan for p in db.query(models.Peminatan).all()
    }
    hasil = []
    for k in semua_kelas:
        jumlah_siswa = (
            db.query(models.Siswa)
            .filter(
                models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran,
                models.Siswa.id_kelas_diterima == k.id_kelas,
            )
            .count()
        )
        hasil.append(
            {
                "id_kelas": k.id_kelas,
                "id_tahun_ajaran": ta.id_tahun_ajaran,
                "nama_tahun_ajaran": ta.nama_tahun_ajaran,
                "id_peminatan": k.id_peminatan,
                "nama_peminatan": pem_map.get(k.id_peminatan),
                "nama_kelas": k.nama_kelas,
                "kuota_maksimal": k.kuota_kelas,
                "terisi": jumlah_siswa,
            }
        )
    return hasil


@app.get("/kelas/{id_kelas}/siswa")
def get_siswa_per_kelas(
    id_kelas: int,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    kelas = db.query(models.Kelas).filter(models.Kelas.id_kelas == id_kelas).first()
    if not kelas:
        raise HTTPException(status_code=404, detail="Kelas tidak ditemukan.")

    daftar_siswa = (
        db.query(models.Siswa)
        .filter(models.Siswa.id_kelas_diterima == id_kelas)
        .order_by(models.Siswa.skor_spk.desc())
        .all()
    )

    hasil_siswa = []
    for s in daftar_siswa:
        status_up = (s.status_validasi_nilai or "").upper()
        jalur = (
            "Pilihan 2"
            if "(PILIHAN 2)" in status_up
            else "Pilihan 1"
            if "(PILIHAN 1)" in status_up
            else None
        )
        hasil_siswa.append(
            {
                "nisn": s.nisn,
                "nama_lengkap": s.nama_lengkap,
                "skor": round(s.skor_spk or 0.0, 4),
                "asal_sekolah": s.asal_sekolah,
                "jalur_pilihan": jalur,
            }
        )

    ta = kelas.tahun_ajaran
    return {
        "nama_kelas": kelas.nama_kelas,
        "nama_tahun_ajaran": ta.nama_tahun_ajaran if ta else None,
        "is_tahun_aktif": bool(ta.is_active) if ta else False,
        "jumlah_siswa": len(hasil_siswa),
        "data_siswa": hasil_siswa,
    }


@app.get("/siswa-ditolak/")
def get_siswa_ditolak(
    tahun_ajaran_id: Optional[int] = None,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ta = _resolve_tahun_ajaran(db, tahun_ajaran_id)
    daftar_siswa = (
        db.query(models.Siswa)
        .filter(
            models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran,
            models.Siswa.status_validasi_nilai.contains("DITOLAK"),
        )
        .order_by(models.Siswa.skor_spk.desc())
        .all()
    )
    pem_map = {
        p.id_peminatan: p.nama_peminatan for p in db.query(models.Peminatan).all()
    }

    hasil_siswa = []
    for s in daftar_siswa:
        nama_pilihan_1 = pem_map.get(s.id_angket_pilihan, "Tidak Memilih")
        nama_pilihan_2 = (
            pem_map.get(s.id_angket_pilihan_2, "-")
            if s.id_angket_pilihan_2
            else None
        )
        hasil_siswa.append(
            {
                "nisn": s.nisn,
                "nama_lengkap": s.nama_lengkap,
                "skor": round(s.skor_spk or 0.0, 4),
                "asal_sekolah": s.asal_sekolah,
                "pilihan_jurusan": nama_pilihan_1,
                "pilihan_jurusan_2": nama_pilihan_2,
            }
        )

    return {
        "nama_kelas": f"Daftar Siswa Tertolak ({ta.nama_tahun_ajaran})",
        "nama_tahun_ajaran": ta.nama_tahun_ajaran,
        "is_tahun_aktif": ta.is_active,
        "jumlah_siswa": len(hasil_siswa),
        "data_siswa": hasil_siswa,
    }


@app.get("/cari-siswa/")
def cari_siswa_global(
    q: str = "",
    tahun_ajaran_id: Optional[int] = None,
    semua_tahun: bool = False,
    tampilkan_semua: bool = False,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q_clean = q.strip()
    if not q_clean and not tampilkan_semua:
        return []

    query = db.query(models.Siswa)
    if q_clean:
        query = query.filter(
            models.Siswa.nama_lengkap.ilike(f"%{q_clean}%")
            | models.Siswa.nisn.contains(q_clean)
            | models.Siswa.nis.contains(q_clean)
        )
    if not semua_tahun:
        ta = _resolve_tahun_ajaran(db, tahun_ajaran_id)
        query = query.filter(models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran)

    limit_val = 500 if tampilkan_semua and not q_clean else 50
    hasil = (
        query.order_by(
            models.Siswa.id_tahun_ajaran.desc(),
            models.Siswa.nama_lengkap.asc(),
        )
        .limit(limit_val)
        .all()
    )
    return [_serialize_siswa(s) for s in hasil]


def _write_styled_sheet(wb: Workbook, title: str, headers: List[str], rows: List[List]):
    safe_title = title[:31]
    ws = wb.create_sheet(title=safe_title)
    ws.append(headers)

    header_fill = PatternFill(
        start_color="1E3A8A", end_color="1E3A8A", fill_type="solid"
    )
    header_font = Font(bold=True, color="FFFFFF")

    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for row in rows:
        ws.append(row)

    for col_idx, h in enumerate(headers, start=1):
        max_len = len(str(h))
        for r in rows[:200]:
            val = r[col_idx - 1] if col_idx - 1 < len(r) else ""
            max_len = max(max_len, len(str(val or "")))
        col_letter = ws.cell(row=1, column=col_idx).column_letter
        ws.column_dimensions[col_letter].width = min(max_len + 4, 42)


@app.get("/export-laporan/")
def export_laporan(
    tahun_ajaran_id: Optional[int] = None,
    _admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ta = _resolve_tahun_ajaran(db, tahun_ajaran_id)
    siswa_all = (
        db.query(models.Siswa)
        .filter(models.Siswa.id_tahun_ajaran == ta.id_tahun_ajaran)
        .order_by(models.Siswa.nama_lengkap.asc())
        .all()
    )
    kelas_objs = (
        db.query(models.Kelas)
        .filter(models.Kelas.id_tahun_ajaran == ta.id_tahun_ajaran)
        .all()
    )
    kelas_all = {k.id_kelas: k.nama_kelas for k in kelas_objs}
    kelas_pem_all = {k.id_kelas: k.id_peminatan for k in kelas_objs}
    pem_all = {
        p.id_peminatan: p.nama_peminatan for p in db.query(models.Peminatan).all()
    }

    base_headers = [
        "Tahun Ajaran",
        "NIS",
        "NISN",
        "Nama Lengkap",
        "Jenis Kelamin (L/P)",
        "Tempat Tanggal Lahir",
        "Alamat",
        "Status Keluarga",
        "Anak Ke",
        "Asal Sekolah",
        "Nama Ayah",
        "Pekerjaan Ayah",
        "Nama Ibu",
        "Pekerjaan Ibu",
        "Alamat Ortu",
        "No Telp Ortu",
        "Nama Wali",
        "Pekerjaan Wali",
        "Alamat Wali",
        "No Telp Wali",
        "Nilai Raport",
        "Nilai Literasi",
        "Nilai Numerasi",
        "Pilihan Jurusan 1",
        "Pilihan Jurusan 2",
    ]
    after_headers = base_headers + [
        "Skor Akhir",
        "Status Kelulusan",
        "Jurusan Diterima",
        "Kelas Penempatan",
    ]
    jurusan_headers = [
        "NIS",
        "NISN",
        "Nama Siswa",
        "Jenis Kelamin (L/P)",
        "Nilai Raport",
        "Literasi",
        "Numerasi",
        "Kelas",
    ]
    kelas_headers = [
        "NIS",
        "NISN",
        "Nama Siswa",
        "Jenis Kelamin (L/P)",
    ]

    rows_mentah = []
    rows_setelah = []
    by_jurusan = {}
    by_kelas = {}
    rows_akun = []

    for s in siswa_all:
        nama_pem_1 = pem_all.get(s.id_angket_pilihan, "Belum Memilih")
        nama_pem_2 = (
            pem_all.get(s.id_angket_pilihan_2, "-")
            if s.id_angket_pilihan_2
            else "-"
        )
        nama_kelas = kelas_all.get(s.id_kelas_diterima, "Belum Ada")
        id_pem_diterima = kelas_pem_all.get(s.id_kelas_diterima)
        nama_jurusan_diterima = (
            pem_all.get(id_pem_diterima, "Belum Ada")
            if id_pem_diterima
            else "Belum Ada"
        )
        status_akhir = s.status_validasi_nilai or "Belum Mengisi Data"
        alamat_ortu = (
            s.alamat_siswa if s.alamat_ortu == "Sama dengan siswa" else s.alamat_ortu
        )
        nis_val = s.nis or ""
        jk_val = (s.jenis_kelamin or "").strip().upper()
        if jk_val not in {"L", "P"}:
            jk_val = "L" if jk_val.startswith("L") else ("P" if jk_val.startswith("P") else "")

        base_row = [
            ta.nama_tahun_ajaran,
            nis_val,
            s.nisn,
            s.nama_lengkap,
            jk_val,
            s.tempat_tanggal_lahir or "",
            s.alamat_siswa or "",
            s.status_keluarga or "",
            s.anak_ke or "",
            s.asal_sekolah or "",
            s.nama_ayah or "",
            s.pekerjaan_ayah or "",
            s.nama_ibu or "",
            s.pekerjaan_ibu or "",
            alamat_ortu or "",
            s.no_telp_ortu or "",
            s.nama_wali or "",
            s.pekerjaan_wali or "",
            s.alamat_wali or "",
            s.no_telp_wali or "",
            s.nilai_raport if s.nilai_raport is not None else "",
            s.nilai_literasi if s.nilai_literasi is not None else "",
            s.nilai_numerasi if s.nilai_numerasi is not None else "",
            nama_pem_1,
            nama_pem_2,
        ]
        rows_mentah.append(base_row)

        skor_val = round(s.skor_spk or 0.0, 4)
        after_row = base_row + [
            skor_val,
            status_akhir,
            nama_jurusan_diterima,
            nama_kelas,
        ]
        rows_setelah.append(after_row)

        if "DITERIMA" in status_akhir.upper():
            jurusan_row = [
                nis_val,
                s.nisn,
                s.nama_lengkap,
                jk_val,
                s.nilai_raport if s.nilai_raport is not None else "",
                s.nilai_literasi if s.nilai_literasi is not None else "",
                s.nilai_numerasi if s.nilai_numerasi is not None else "",
                nama_kelas,
            ]
            kelas_row = [
                nis_val,
                s.nisn,
                s.nama_lengkap,
                jk_val,
            ]
            by_jurusan.setdefault(nama_jurusan_diterima, []).append(
                (skor_val, s.nama_lengkap.lower(), jurusan_row)
            )
            by_kelas.setdefault(nama_kelas, []).append(
                (s.nama_lengkap.lower(), kelas_row)
            )

        rows_akun.append(
            [ta.nama_tahun_ajaran, nis_val, s.nama_lengkap, s.nisn, jk_val, status_akhir]
        )

    wb = Workbook()
    wb.remove(wb.active)

    _write_styled_sheet(wb, "Data Mentah", base_headers, rows_mentah)
    _write_styled_sheet(wb, "Data Setelah Diolah", after_headers, rows_setelah)

    for jurusan, items in sorted(by_jurusan.items()):
        sorted_rows = [
            r for _, _, r in sorted(items, key=lambda x: (-x[0], x[1]))
        ]
        _write_styled_sheet(wb, f"Jurusan {jurusan}", jurusan_headers, sorted_rows)

    for kelas, items in sorted(by_kelas.items()):
        sorted_rows = [r for _, r in sorted(items, key=lambda x: x[0])]
        _write_styled_sheet(wb, f"Kelas {kelas}", kelas_headers, sorted_rows)

    _write_styled_sheet(
        wb,
        "Daftar Akun Siswa",
        [
            "Tahun Ajaran",
            "NIS",
            "Nama Lengkap",
            "Username (NISN)",
            "Jenis Kelamin (L/P)",
            "Status Pemetaan",
        ],
        rows_akun,
    )

    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)

    safe_year_slug = re.sub(r"[^A-Za-z0-9_-]+", "-", ta.nama_tahun_ajaran).strip("-")
    filename = f"Laporan_Pemetaan_Siswa_{safe_year_slug}.xlsx"
    headers = {"Content-Disposition": f"attachment; filename={filename}"}
    return Response(
        content=buffer.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers,
    )
