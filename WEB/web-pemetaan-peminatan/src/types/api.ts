export type UserRole = 'siswa' | 'admin';

export const JURUSAN_OPTIONS = [
  { id: 1, nama: 'FISIKA' },
  { id: 2, nama: 'KIMIA' },
  { id: 3, nama: 'IPA' },
  { id: 4, nama: 'IPS' },
  { id: 5, nama: 'SOSIOLOGI' },
  { id: 6, nama: 'GEOGRAFI' },
] as const;

export function getJurusanName(id?: number | null): string {
  if (!id) return '-';
  const found = JURUSAN_OPTIONS.find((j) => j.id === id);
  return found ? found.nama : `Peminatan #${id}`;
}

export function formatJenisKelamin(jk?: string | null): string {
  if (!jk) return '-';
  const upper = jk.trim().toUpperCase();
  if (upper === 'L') return 'L (Laki-laki)';
  if (upper === 'P') return 'P (Perempuan)';
  return jk;
}

export interface DefaultResponse {
  status?: string;
  pesan?: string;
}

export interface TahunAjaranAktif {
  id_tahun_ajaran: number;
  nama_tahun_ajaran: string;
  is_active: boolean;
}

export interface TahunAjaranSummary extends TahunAjaranAktif {
  created_at: string | null;
  jumlah_siswa: number;
  jumlah_sudah_isi_nilai?: number;
  jumlah_kelas: number;
  jumlah_diterima: number;
  jumlah_ditolak?: number;
  total_kuota: number;
}

export interface BuatTahunAjaranRequest {
  nama_tahun_ajaran: string;
  salin_struktur_kelas: boolean;
}

export interface TahunAjaranActionResponse extends DefaultResponse {
  tahun_ajaran: TahunAjaranSummary;
}

export interface ResetTahunAjaranRequest {
  hapus_kelas: boolean;
}

export interface ResetTahunAjaranResponse extends DefaultResponse {
  jumlah_siswa_dihapus: number;
  jumlah_akun_dihapus: number;
  jumlah_kelas_dihapus: number;
  tahun_ajaran: TahunAjaranSummary;
}

export interface LoginRequest {
  nisn: string;
  password: string;
}

export interface LoginResponse {
  status?: string;
  pesan?: string;
  role?: UserRole;
  nisn?: string;
  access_token?: string;
  token_type?: string;
}

export interface RegisterRequest {
  nisn: string;
  password: string;
  nama_lengkap: string;
}

export interface RegisterResponse {
  status?: string;
  pesan?: string;
  nisn?: string;
}

export interface ProfilSiswaResponse {
  id_siswa?: number;
  id_tahun_ajaran?: number;
  nama_tahun_ajaran?: string | null;
  is_tahun_aktif?: boolean;
  nisn: string;
  nis?: string | null;
  nama_lengkap: string;
  jenis_kelamin?: string | null;
  tempat_tanggal_lahir: string | null;
  alamat_siswa: string | null;
  status_keluarga: string | null;
  anak_ke: number | null;
  asal_sekolah: string | null;
  nama_ayah: string | null;
  pekerjaan_ayah: string | null;
  nama_ibu: string | null;
  pekerjaan_ibu: string | null;
  alamat_ortu: string | null;
  no_telp_ortu: string | null;
  nama_wali: string | null;
  pekerjaan_wali: string | null;
  alamat_wali: string | null;
  no_telp_wali: string | null;
  nilai_raport: number | null;
  nilai_literasi: number | null;
  nilai_numerasi: number | null;
  id_angket_pilihan: number | null;
  id_angket_pilihan_2: number | null;
  skor_spk: number | null;
  status_validasi_nilai: string | null;
  id_kelas_diterima?: number | null;
}

export interface UpdateProfilRequest {
  nisn: string;
  nis: string | null;
  jenis_kelamin: string | null;
  tempat_tanggal_lahir: string;
  alamat_siswa: string;
  status_keluarga: string;
  anak_ke: number;
  asal_sekolah: string;
  nama_ayah: string;
  pekerjaan_ayah: string;
  nama_ibu: string;
  pekerjaan_ibu: string;
  alamat_ortu: string;
  no_telp_ortu: string;
  nama_wali: string | null;
  pekerjaan_wali: string | null;
  no_telp_wali: string | null;
  alamat_wali: string | null;
}

export interface UpdateNilaiRequest {
  nisn: string;
  nilai_raport: number;
  nilai_literasi: number;
  nilai_numerasi: number;
  id_angket_pilihan: number;
  id_angket_pilihan_2: number;
}

export interface InputKelas {
  nama_kelas: string;
  kuota_kelas: number;
}

export interface SetupPeminatanRequest {
  nama_peminatan: string;
  daftar_kelas: InputKelas[];
}

export interface SiswaDiterima {
  nama: string;
  kelas: string;
  skor_akhir: number;
  jalur_pilihan?: string | null;
}

export interface EksekusiResponse {
  status: string;
  jurusan: string;
  kuota_tersedia: number;
  diterima_pilihan_1?: number;
  diterima_pilihan_2?: number;
  total_ditolak?: number;
  siswa_diterima: SiswaDiterima[];
}

export interface KelasResponse {
  id_kelas: number;
  id_tahun_ajaran?: number;
  nama_tahun_ajaran?: string | null;
  id_peminatan?: number;
  nama_peminatan?: string | null;
  nama_kelas: string;
  kuota_maksimal: number;
  terisi: number;
}

export interface SiswaDetail {
  nisn: string | null;
  nama_lengkap: string | null;
  skor: number | null;
  asal_sekolah: string | null;
  pilihan_jurusan?: string | null;
  pilihan_jurusan_2?: string | null;
  jalur_pilihan?: string | null;
}

export interface DetailKelasResponse {
  nama_kelas: string;
  nama_tahun_ajaran?: string | null;
  is_tahun_aktif?: boolean;
  jumlah_siswa: number;
  data_siswa: SiswaDetail[];
}
