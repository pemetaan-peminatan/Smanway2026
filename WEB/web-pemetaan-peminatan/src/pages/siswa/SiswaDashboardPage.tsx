import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  GraduationCap,
  Lock,
  ArrowRight,
  RefreshCw,
  Award,
  BookOpen,
  Compass,
  CheckCircle2,
  AlertCircle,
  CalendarRange,
  Archive,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getJurusanName, type ProfilSiswaResponse } from '../../types/api';
import { StatusBadge } from '../../components/StatusBadge';

export function SiswaDashboardPage() {
  const { session } = useAuth();
  const { showToast } = useToast();
  const [profil, setProfil] = useState<ProfilSiswaResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfil = useCallback(async () => {
    if (!session?.nisn) return;
    setLoading(true);
    try {
      const data = await api.getProfilSiswa(session.nisn);
      setProfil(data);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat data siswa.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [session?.nisn, showToast]);

  useEffect(() => {
    loadProfil();
  }, [loadProfil]);

  const isNilaiTerisi =
    profil?.nilai_raport !== null &&
    profil?.nilai_raport !== undefined &&
    profil.nilai_raport > 0;

  const isAkademikTerkunci = isNilaiTerisi || profil?.is_tahun_aktif === false;

  const isArsipTahun = profil?.is_tahun_aktif === false;

  const isBiodataLengkap = Boolean(
    profil?.nis &&
      profil?.jenis_kelamin &&
      profil?.tempat_tanggal_lahir &&
      profil?.alamat_siswa &&
      profil?.asal_sekolah &&
      profil?.nama_ayah &&
      profil?.nama_ibu
  );

  const statusText = profil?.status_validasi_nilai || 'Data Belum Lengkap';
  const statusUpper = statusText.toUpperCase();
  const isDiterima = statusUpper.includes('DITERIMA');
  const isDitolak = statusUpper.includes('DITOLAK') || statusUpper.includes('TIDAK');
  const statusBannerStyle = isDiterima
    ? 'from-emerald-600 to-teal-600 shadow-emerald-600/20'
    : isDitolak
      ? 'from-rose-600 to-red-600 shadow-rose-600/20'
      : 'from-blue-600 to-indigo-700 shadow-blue-600/20';

  const progressSteps = [
    {
      step: 1,
      title: 'Lengkapi Biodata',
      done: isBiodataLengkap,
      subtitle: isBiodataLengkap ? 'Biodata lengkap' : 'Belum lengkap',
    },
    {
      step: 2,
      title: 'Nilai & Pilihan 1–2',
      done: isNilaiTerisi,
      subtitle: isNilaiTerisi ? 'Terkirim & terkunci' : 'Belum diisi',
    },
    {
      step: 3,
      title: 'Hasil Penempatan',
      done: isDiterima,
      warning: isDitolak,
      subtitle: isDiterima
        ? 'Sudah ditempatkan'
        : isDitolak
          ? 'Kuota penuh'
          : isNilaiTerisi
            ? 'Menunggu hasil pemetaan'
            : 'Belum diproses',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-xl sm:p-8 ${statusBannerStyle}`}
      >
        <div className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-wider text-white/80 uppercase">
              Portal Pemetaan Peminatan Siswa
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {loading
                ? 'Memuat data...'
                : `Halo, ${profil?.nama_lengkap || session?.nisn}!`}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-white/85">
              <span>
                NISN: <span className="font-bold">{session?.nisn}</span>
              </span>
              {profil?.nama_tahun_ajaran && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold text-white">
                  <CalendarRange className="h-3 w-3" />
                  TA {profil.nama_tahun_ajaran}
                  {isArsipTahun ? ' (Arsip)' : ''}
                </span>
              )}
            </p>

            <div className="mt-5 inline-flex flex-col gap-1 rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-xs">
              <span className="text-[11px] font-semibold tracking-wider text-white/80 uppercase">
                Status Pemetaan
              </span>
              <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                {loading ? 'Memeriksa status...' : statusText}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={loadProfil}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/25 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Perbarui</span>
          </button>
        </div>
      </div>

      {/* 3-Step Student Progress Tracker */}
      {!loading && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-extrabold tracking-wide text-slate-800 uppercase">
              Tahapan Pemetaan Peminatan Anda
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {isDiterima
                ? 'Semua tahap selesai'
                : isDitolak
                  ? 'Silakan hubungi Guru BK / Admin untuk arahan lanjutan'
                  : !isBiodataLengkap
                    ? 'Langkah berikutnya: Lengkapi Data Pribadi'
                    : !isNilaiTerisi
                      ? 'Langkah berikutnya: Isi Nilai & Pilihan 1–2'
                      : 'Data lengkap — menunggu proses pemetaan dari sekolah'}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {progressSteps.map((item) => (
              <div
                key={item.step}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                  item.done
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : item.warning
                      ? 'border-rose-200 bg-rose-50/60'
                      : 'border-slate-200/80 bg-slate-50/70'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                    item.done
                      ? 'bg-emerald-600 text-white'
                      : item.warning
                        ? 'bg-rose-600 text-white'
                        : 'bg-white text-slate-500 ring-1 ring-slate-200'
                  }`}
                >
                  {item.done ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : item.warning ? (
                    <AlertCircle className="h-5 w-5" />
                  ) : (
                    item.step
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p
                    className={`truncate text-xs font-semibold ${
                      item.done
                        ? 'text-emerald-700'
                        : item.warning
                          ? 'text-rose-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Archive Notice for Past Cohort Students */}
      {isArsipTahun && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-amber-950">
          <Archive className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <p className="text-xs leading-relaxed font-medium">
            <strong>Arsip Histori (TA {profil?.nama_tahun_ajaran}):</strong>{' '}
            Periode tahun ajaran ini telah selesai dan diarsipkan. Anda tetap
            dapat melihat hasil pemetaan dan profil Anda, namun perubahan data
            sudah ditutup.
          </p>
        </div>
      )}

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Rata-rata Raport
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {profil?.nilai_raport ?? '-'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Literasi: {profil?.nilai_literasi ?? '-'} • Numerasi:{' '}
            {profil?.nilai_numerasi ?? '-'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Pilihan Peminatan
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Compass className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900">
            1. {getJurusanName(profil?.id_angket_pilihan)}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            2. {getJurusanName(profil?.id_angket_pilihan_2)} (Alternatif)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Skor Akhir
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {profil?.skor_spk ? profil.skor_spk.toFixed(4) : '0.0000'}
          </p>
          <div className="mt-1.5">
            <StatusBadge status={profil?.status_validasi_nilai} size="sm" />
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div>
        <h2 className="mb-3 text-base font-bold text-slate-800">
          Langkah Pengisian Data
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Card 1: Input Biodata Pribadi */}
          <Link
            to="/siswa/data-pribadi"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                  <UserCheck className="h-6 w-6" />
                </div>
                {isBiodataLengkap ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Lengkap
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Perlu Diisi
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                Data Pribadi & Keluarga
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                Lengkapi biodata diri, asal sekolah, data orang tua, serta data wali
                (opsional). Dapat diperbarui kapan saja.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-blue-600">
              <span>{isBiodataLengkap ? 'Perbarui Biodata' : 'Isi Biodata Sekarang'}</span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          {/* Card 2: Input Nilai & Angket (Auto-Lock) */}
          {isAkademikTerkunci ? (
            <button
              type="button"
              onClick={() =>
                showToast(
                  'Data sudah terkunci. Hubungi Admin jika Anda ingin melakukan perubahan.',
                  'info'
                )
              }
              className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/40 p-6 text-left shadow-xs transition hover:bg-amber-50/80"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Lock className="h-6 w-6" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <Lock className="h-3.5 w-3.5" />
                    Terkunci
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  Data Akademik Terkunci
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Nilai raport, psikotes, dan pilihan peminatan sudah dikirim dan
                  dikunci otomatis. Hubungi Admin jika perlu mengubah data.
                </p>
              </div>
              <div className="mt-5 text-xs font-bold text-amber-800">
                Pilihan 1: {getJurusanName(profil?.id_angket_pilihan)} • Pilihan 2:{' '}
                {getJurusanName(profil?.id_angket_pilihan_2)}
              </div>
            </button>
          ) : (
            <Link
              to="/siswa/data-akademik"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-amber-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 transition group-hover:bg-amber-500 group-hover:text-white">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Belum Diisi
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  Nilai & Angket Peminatan
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  Masukkan rata-rata nilai raport, skor literasi, skor numerasi, dan
                  tentukan jurusan peminatan Pilihan 1 & 2 Anda.
                </p>
              </div>
              <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-amber-600">
                <span>Isi Nilai & Angket</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
