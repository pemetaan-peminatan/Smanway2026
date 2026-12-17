import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Users,
  ShieldCheck,
  GraduationCap,
  LogOut,
  Edit3,
  Loader2,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  formatJenisKelamin,
  getJurusanName,
  type ProfilSiswaResponse,
} from '../../types/api';
import { StatusBadge } from '../../components/StatusBadge';

function DetailRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2.5 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-800 sm:text-right">
        {value === null || value === undefined || value === '' ? '-' : String(value)}
      </span>
    </div>
  );
}

export function SiswaProfilePage() {
  const { session, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profil, setProfil] = useState<ProfilSiswaResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!session?.nisn) return;
      setLoading(true);
      try {
        const data = await api.getProfilSiswa(session.nisn);
        setProfil(data);
      } catch (err) {
        const msg =
          err instanceof ApiError ? err.message : 'Gagal memuat profil siswa.';
        showToast(msg, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [session?.nisn, showToast]);

  const handleLogout = () => {
    logout();
    showToast('Berhasil Logout', 'info');
    navigate('/login', { replace: true });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white py-24">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Profile Card */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-extrabold text-white shadow-lg shadow-blue-600/20">
            {(profil?.nama_lengkap || 'S').charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              {profil?.nama_lengkap || '-'}
            </h1>
            <p className="text-sm font-medium text-slate-500">
              NISN: {profil?.nisn || session?.nisn}
              {profil?.nama_tahun_ajaran
                ? ` • TA ${profil.nama_tahun_ajaran}`
                : ''}
            </p>
            <div className="mt-2">
              <StatusBadge status={profil?.status_validasi_nilai} size="sm" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {profil?.is_tahun_aktif !== false && (
            <Link
              to="/siswa/data-pribadi"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit Biodata</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <User className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Data Pribadi</h2>
          </div>
          <div>
            <DetailRow label="Nama Lengkap" value={profil?.nama_lengkap} />
            <DetailRow label="NIS" value={profil?.nis} />
            <DetailRow label="NISN" value={profil?.nisn} />
            <DetailRow
              label="Jenis Kelamin"
              value={formatJenisKelamin(profil?.jenis_kelamin)}
            />
            <DetailRow label="Tempat, Tanggal Lahir" value={profil?.tempat_tanggal_lahir} />
            <DetailRow label="Alamat" value={profil?.alamat_siswa} />
            <DetailRow
              label="Status Keluarga"
              value={
                profil?.status_keluarga
                  ? `${profil.status_keluarga} (Anak ke-${profil.anak_ke ?? 0})`
                  : '-'
              }
            />
            <DetailRow label="Asal Sekolah" value={profil?.asal_sekolah} />
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Data Akademik & Pemetaan
            </h2>
          </div>
          <div>
            <DetailRow label="Rata-rata Raport" value={profil?.nilai_raport ?? '0.0'} />
            <DetailRow label="Skor Literasi" value={profil?.nilai_literasi ?? '0.0'} />
            <DetailRow label="Skor Numerasi" value={profil?.nilai_numerasi ?? '0.0'} />
            <DetailRow
              label="Pilihan Peminatan 1 (Utama)"
              value={getJurusanName(profil?.id_angket_pilihan)}
            />
            <DetailRow
              label="Pilihan Peminatan 2 (Alternatif)"
              value={getJurusanName(profil?.id_angket_pilihan_2)}
            />
            <DetailRow
              label="Skor Akhir"
              value={profil?.skor_spk != null ? profil.skor_spk.toFixed(4) : '0.0000'}
            />
            <DetailRow
              label="Status Pemetaan"
              value={profil?.status_validasi_nilai || 'Belum Mengisi Data'}
            />
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Data Orang Tua</h2>
          </div>
          <div>
            <DetailRow
              label="Ayah"
              value={
                profil?.nama_ayah
                  ? `${profil.nama_ayah} (${profil.pekerjaan_ayah || '-'})`
                  : '-'
              }
            />
            <DetailRow
              label="Ibu"
              value={
                profil?.nama_ibu
                  ? `${profil.nama_ibu} (${profil.pekerjaan_ibu || '-'})`
                  : '-'
              }
            />
            <DetailRow label="Alamat Orang Tua" value={profil?.alamat_ortu} />
            <DetailRow label="No. Telp/HP" value={profil?.no_telp_ortu} />
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Data Wali</h2>
          </div>
          <div>
            <DetailRow label="Nama Wali" value={profil?.nama_wali} />
            <DetailRow label="Pekerjaan" value={profil?.pekerjaan_wali} />
            <DetailRow label="Alamat" value={profil?.alamat_wali} />
            <DetailRow label="No. Telp/HP" value={profil?.no_telp_wali} />
          </div>
        </section>
      </div>
    </div>
  );
}
