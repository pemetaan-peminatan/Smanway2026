from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from database import Base


def utc_now():
    return datetime.now(timezone.utc)


class TahunAjaran(Base):
    __tablename__ = "tb_tahun_ajaran"

    id_tahun_ajaran = Column(Integer, primary_key=True, index=True)
    nama_tahun_ajaran = Column(String(32), unique=True, index=True, nullable=False)
    is_active = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    kelas = relationship(
        "Kelas",
        back_populates="tahun_ajaran",
        cascade="all, delete-orphan",
    )
    siswa = relationship(
        "Siswa",
        back_populates="tahun_ajaran",
        cascade="all, delete-orphan",
    )


class User(Base):
    __tablename__ = "tb_users"

    id_user = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    role = Column(String(20), default="siswa", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    siswa = relationship(
        "Siswa",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Peminatan(Base):
    __tablename__ = "tb_peminatan"

    id_peminatan = Column(Integer, primary_key=True, index=True)
    nama_peminatan = Column(String(64), unique=True, nullable=False)
    kapasitas_total = Column(Integer, default=0, nullable=False)

    kelas = relationship(
        "Kelas",
        back_populates="peminatan",
        cascade="all, delete-orphan",
    )


class Kelas(Base):
    __tablename__ = "tb_kelas"
    __table_args__ = (
        UniqueConstraint(
            "id_tahun_ajaran", "nama_kelas", name="uq_kelas_tahun_nama"
        ),
    )

    id_kelas = Column(Integer, primary_key=True, index=True)
    id_tahun_ajaran = Column(
        Integer,
        ForeignKey("tb_tahun_ajaran.id_tahun_ajaran", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    nama_kelas = Column(String(64), nullable=False)
    id_peminatan = Column(
        Integer, ForeignKey("tb_peminatan.id_peminatan"), nullable=False
    )
    kuota_kelas = Column(Integer, nullable=False)

    tahun_ajaran = relationship("TahunAjaran", back_populates="kelas")
    peminatan = relationship("Peminatan", back_populates="kelas")
    siswa = relationship("Siswa", back_populates="kelas_diterima")


class Siswa(Base):
    __tablename__ = "tb_siswa"

    id_siswa = Column(Integer, primary_key=True, index=True)
    id_user = Column(
        Integer, ForeignKey("tb_users.id_user", ondelete="CASCADE"), nullable=False
    )
    id_tahun_ajaran = Column(
        Integer,
        ForeignKey("tb_tahun_ajaran.id_tahun_ajaran", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    nisn = Column(String(32), unique=True, index=True, nullable=False)
    nis = Column(String(32), index=True, nullable=True)

    # Data Profil & Keluarga
    nama_lengkap = Column(String(128), nullable=False)
    jenis_kelamin = Column(String(16), nullable=True)
    tempat_tanggal_lahir = Column(String(128), nullable=True)
    alamat_siswa = Column(String(255), nullable=True)
    status_keluarga = Column(String(32), nullable=True)
    anak_ke = Column(Integer, nullable=True)
    asal_sekolah = Column(String(128), nullable=True)

    # Data Orang Tua
    nama_ayah = Column(String(128), nullable=True)
    pekerjaan_ayah = Column(String(128), nullable=True)
    nama_ibu = Column(String(128), nullable=True)
    pekerjaan_ibu = Column(String(128), nullable=True)
    alamat_ortu = Column(String(255), nullable=True)
    no_telp_ortu = Column(String(32), nullable=True)

    # Data Wali (Opsional)
    nama_wali = Column(String(128), nullable=True)
    pekerjaan_wali = Column(String(128), nullable=True)
    no_telp_wali = Column(String(32), nullable=True)
    alamat_wali = Column(String(255), nullable=True)

    # Data Akademik & Filter Peminatan (Pilihan 1 & 2)
    nilai_raport = Column(Float, nullable=True)
    nilai_literasi = Column(Float, nullable=True)
    nilai_numerasi = Column(Float, nullable=True)
    id_angket_pilihan = Column(
        Integer, ForeignKey("tb_peminatan.id_peminatan"), nullable=True
    )
    id_angket_pilihan_2 = Column(
        Integer, ForeignKey("tb_peminatan.id_peminatan"), nullable=True
    )

    # Hasil SPK & Distribusi Kelas
    skor_spk = Column(Float, default=0.0, nullable=False)
    status_validasi_nilai = Column(String(128), default="Belum Mengisi Data")
    id_kelas_diterima = Column(
        Integer, ForeignKey("tb_kelas.id_kelas", ondelete="SET NULL"), nullable=True
    )

    user = relationship("User", back_populates="siswa")
    tahun_ajaran = relationship("TahunAjaran", back_populates="siswa")
    kelas_diterima = relationship("Kelas", back_populates="siswa")
