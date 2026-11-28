import os
from sqlalchemy import text
from sqlalchemy.orm import Session
import models
from security import hash_password

MASTER_PEMINATAN = [
    (1, "FISIKA"),
    (2, "KIMIA"),
    (3, "IPA"),
    (4, "IPS"),
    (5, "SOSIOLOGI"),
    (6, "GEOGRAFI"),
]


def seed_initial_data(db: Session) -> None:
    """Inisialisasi master peminatan (ID 1-6), tahun ajaran awal, dan akun Admin bawaan."""
    # 1. Seed 6 master peminatan dengan ID yang konsisten
    inserted_peminatan = False
    for pem_id, nama in MASTER_PEMINATAN:
        existing = (
            db.query(models.Peminatan)
            .filter(models.Peminatan.id_peminatan == pem_id)
            .first()
        )
        if not existing:
            by_name = (
                db.query(models.Peminatan)
                .filter(models.Peminatan.nama_peminatan == nama)
                .first()
            )
            if not by_name:
                db.add(
                    models.Peminatan(
                        id_peminatan=pem_id,
                        nama_peminatan=nama,
                        kapasitas_total=0,
                    )
                )
                inserted_peminatan = True

    # 2. Seed Tahun Ajaran aktif awal jika belum ada sama sekali
    existing_ta = db.query(models.TahunAjaran).first()
    if not existing_ta:
        default_ta_name = os.getenv("DEFAULT_TAHUN_AJARAN", "2026/2027").strip()
        db.add(
            models.TahunAjaran(
                nama_tahun_ajaran=default_ta_name,
                is_active=True,
            )
        )
    else:
        has_active = (
            db.query(models.TahunAjaran)
            .filter(models.TahunAjaran.is_active.is_(True))
            .first()
        )
        if not has_active:
            latest = (
                db.query(models.TahunAjaran)
                .order_by(models.TahunAjaran.id_tahun_ajaran.desc())
                .first()
            )
            if latest:
                latest.is_active = True

    # 3. Seed akun Admin default jika belum ada admin sama sekali
    admin_username = os.getenv("DEFAULT_ADMIN_USERNAME", "admin").strip()
    admin_password = os.getenv("DEFAULT_ADMIN_PASSWORD", "admin123").strip()

    existing_admin = (
        db.query(models.User).filter(models.User.username == admin_username).first()
    )
    if not existing_admin:
        db.add(
            models.User(
                username=admin_username,
                password_hash=hash_password(admin_password),
                role="admin",
            )
        )

    db.commit()

    # 4. Sinkronkan sequence PostgreSQL setelah insert ID eksplisit 1..6 (aman untuk Supabase)
    if inserted_peminatan and db.bind and db.bind.dialect.name == "postgresql":
        try:
            db.execute(
                text(
                    "SELECT setval(pg_get_serial_sequence('tb_peminatan', 'id_peminatan'), "
                    "COALESCE((SELECT MAX(id_peminatan) FROM tb_peminatan), 1), true)"
                )
            )
            db.commit()
        except Exception:
            db.rollback()
