from typing import List, Optional
from pydantic import BaseModel, Field


class PendaftaranSiswa(BaseModel):
    nisn: str = Field(..., min_length=3, max_length=32)
    password: str = Field(..., min_length=4, max_length=128)
    nama_lengkap: str = Field(..., min_length=2, max_length=128)


class LoginUser(BaseModel):
    nisn: str = Field(..., min_length=1, max_length=64)
    password: str = Field(..., min_length=1, max_length=128)


class UpdateProfil(BaseModel):
    nisn: str
    nis: Optional[str] = None
    jenis_kelamin: Optional[str] = None
    tempat_tanggal_lahir: str = ""
    alamat_siswa: str = ""
    status_keluarga: str = ""
    anak_ke: int = 0
    asal_sekolah: str = ""
    nama_ayah: str = ""
    pekerjaan_ayah: str = ""
    nama_ibu: str = ""
    pekerjaan_ibu: str = ""
    alamat_ortu: str = ""
    no_telp_ortu: str = ""
    nama_wali: Optional[str] = None
    pekerjaan_wali: Optional[str] = None
    no_telp_wali: Optional[str] = None
    alamat_wali: Optional[str] = None


class UpdateNilai(BaseModel):
    nisn: str
    nilai_raport: float = Field(..., ge=0.0, le=100.0)
    nilai_literasi: float = Field(..., ge=0.0, le=150.0)
    nilai_numerasi: float = Field(..., ge=0.0, le=150.0)
    id_angket_pilihan: int = Field(..., ge=1)
    id_angket_pilihan_2: Optional[int] = Field(default=None, ge=1)


class InputKelas(BaseModel):
    nama_kelas: str = Field(..., min_length=1, max_length=64)
    kuota_kelas: int = Field(..., ge=1)


class InputPeminatan(BaseModel):
    nama_peminatan: str = Field(..., min_length=1, max_length=64)
    daftar_kelas: List[InputKelas] = Field(..., min_length=1)


class BuatTahunAjaranRequest(BaseModel):
    nama_tahun_ajaran: str = Field(..., min_length=4, max_length=32)
    salin_struktur_kelas: bool = True


class ResetPasswordSiswaRequest(BaseModel):
    password_baru: str = Field(..., min_length=4, max_length=128)


class ResetTahunAjaranRequest(BaseModel):
    hapus_kelas: bool = False
