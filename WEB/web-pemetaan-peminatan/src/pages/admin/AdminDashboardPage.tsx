import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Loader2,
  School,
  Users,
  UserCheck,
  CheckCircle2,
  Sparkles,
  Trophy,
  ArrowRight,
  RefreshCw,
  CalendarRange,
  Archive,
  AlertTriangle,
  Sliders,
  FileSpreadsheet,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useTahunAjaran } from '../../context/TahunAjaranContext';
import { useToast } from '../../context/ToastContext';
import type { EksekusiResponse, KelasResponse } from '../../types/api';
import { ConfirmModal } from '../../components/ConfirmModal';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const {
    selectedTahun,
    selectedTahunId,
    isViewingArchive,
    loadingTahun,
    selectActiveTahun,
    refreshTahunList,
  } = useTahunAjaran();

  const [daftarKelas, setDaftarKelas] = useState<KelasResponse[]>([]);
  const [loadingKelas, setLoadingKelas] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [hasil, setHasil] = useState<EksekusiResponse | null>(null);

  const loadRingkasan = useCallback(async () => {
    setLoadingKelas(true);
    try {
      const data = await api.getDaftarKelas(selectedTahunId);
      setDaftarKelas(data);
    } catch {
      // Keep quiet on initial summary load failure
    } finally {
      setLoadingKelas(false);
    }
  }, [selectedTahunId]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([loadRingkasan(), refreshTahunList()]);
  }, [loadRingkasan, refreshTahunList]);

  useEffect(() => {
    setHasil(null);
    loadRingkasan();
  }, [loadRingkasan]);

  const totalAkunSiswa = selectedTahun?.jumlah_siswa ?? 0;
  const sudahIsiNilai = selectedTahun?.jumlah_sudah_isi_nilai;
  const totalDitolak = selectedTahun?.jumlah_ditolak ?? 0;
  const totalKelas = daftarKelas.length;
  const totalKuota = daftarKelas.reduce((acc, k) => acc + k.kuota_maksimal, 0);
  const totalTerisi = daftarKelas.reduce((acc, k) => acc + k.terisi, 0);
  const sisaKuota = Math.max(0, totalKuota - totalTerisi);

  const readinessWarning =
    !loadingKelas && totalKelas === 0
      ? 'Belum ada kelas dan kuota yang diatur. Atur kelas terlebih dahulu di menu Pengaturan Kuota sebelum menjalankan penjurusan.'
      : !loadingTahun && sudahIsiNilai === 0
        ? 'Belum ada siswa yang mengisi nilai akademik & pilihan peminatan pada tahun ajaran ini.'
        : null;

  const adminChecklist = [
    {
      step: 1,
      title: 'Atur Kuota & Kelas',
      done: totalKelas > 0,
      desc:
        totalKelas > 0
          ? `${totalKelas} kelas (${totalKuota} kursi)`
          : 'Belum diatur',
      to: '/admin/kuota',
      icon: Sliders,
    },
    {
      step: 2,
      title: 'Siswa Isi Nilai',
      done: (sudahIsiNilai ?? 0) > 0,
      desc: `${sudahIsiNilai ?? 0} / ${totalAkunSiswa} akun`,
      to: '/admin/kelas',
      icon: UserCheck,
    },
    {
      step: 3,
      title: 'Proses Penjurusan',
      done: totalTerisi > 0 || totalDitolak > 0,
      desc:
        totalTerisi > 0
          ? `${totalTerisi} diterima${totalDitolak > 0 ? ` • ${totalDitolak} tertolak` : ''}`
          : 'Belum dijalankan',
      to: null as string | null,
      icon: Play,
    },
    {
      step: 4,
      title: 'Unduh Excel & Arsip',
      done: false,
      desc: 'Ekspor laporan .xlsx',
      to: '/admin/profil',
      icon: FileSpreadsheet,
    },
  ];

  const handleEksekusi = async () => {
    setConfirmOpen(false);
    setExecuting(true);
    try {
      const res = await api.eksekusiPenjurusanGlobal();
      setHasil(res);
      if (res.siswa_diterima && res.siswa_diterima.length > 0) {
        showToast(
          'Penjurusan global berhasil dijalankan untuk tahun ajaran aktif!',
          'success'
        );
      } else {
        showToast('Tidak ada data yang memenuhi kriteria penjurusan.', 'info');
      }
      await Promise.all([loadRingkasan(), refreshTahunList()]);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal memproses penjurusan massal.';
      showToast(msg, 'error');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Dashboard Admin
            </h1>
            {selectedTahun && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  isViewingArchive
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                <CalendarRange className="h-3.5 w-3.5" />
                <span>
                  TA {selectedTahun.nama_tahun_ajaran}{' '}
                  {isViewingArchive ? '(Arsip)' : '(Aktif)'}
                </span>
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">
            Pantau kuota peminatan dan distribusi kelas otomatis SMAN 1 Wanayasa.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={loadingKelas || loadingTahun}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              loadingKelas || loadingTahun ? 'animate-spin' : ''
            }`}
          />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="col-span-2 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white to-sky-50/50 p-5 shadow-xs sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-sky-700/80 uppercase">
              Akun Siswa
            </span>
            <UserCheck className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-sky-900">
            {loadingTahun && !selectedTahun ? '...' : totalAkunSiswa}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {sudahIsiNilai !== undefined
              ? `${sudahIsiNilai} sudah isi nilai`
              : `Terdaftar di TA ${selectedTahun?.nama_tahun_ajaran || '-'}`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Total Kelas
            </span>
            <School className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {loadingKelas ? '...' : totalKelas}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Kelas di TA {selectedTahun?.nama_tahun_ajaran || '-'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Total Kapasitas
            </span>
            <Users className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {loadingKelas ? '...' : totalKuota}
          </p>
          <p className="mt-1 text-xs text-slate-500">Kuota maksimal siswa</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Siswa Diterima
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-emerald-700">
            {loadingKelas ? '...' : totalTerisi}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dari {selectedTahun?.jumlah_siswa ?? totalTerisi} siswa terdaftar
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Sisa Kuota
            </span>
            <Sparkles className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-2xl font-extrabold text-amber-600">
            {loadingKelas ? '...' : sisaKuota}
          </p>
          <p className="mt-1 text-xs text-slate-500">Kursi masih tersedia</p>
        </div>
      </div>

      {/* Admin Operational Checklist (Active Year) */}
      {!isViewingArchive && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase">
              Alur Kerja Pemetaan TA {selectedTahun?.nama_tahun_ajaran || ''}
            </h2>
            <span className="text-xs font-medium text-slate-400">
              Klik langkah untuk membuka halaman terkait
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {adminChecklist.map((item) => {
              const Icon = item.icon;
              const content = (
                <div
                  className={`flex h-full items-center gap-3 rounded-2xl border p-3.5 transition ${
                    item.done
                      ? 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-300'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/40'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      item.done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200'
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-slate-900">
                      {item.step}. {item.title}
                    </p>
                    <p
                      className={`truncate text-[11px] font-semibold ${
                        item.done ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
              return item.to ? (
                <Link key={item.step} to={item.to} className="block">
                  {content}
                </Link>
              ) : (
                <div key={item.step}>{content}</div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Action Card: Penjurusan Global (or Archive Info) */}
      {isViewingArchive ? (
        <div className="rounded-3xl border border-amber-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Archive className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Arsip Histori Tahun Ajaran {selectedTahun?.nama_tahun_ajaran}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Eksekusi penjurusan dinonaktifkan pada mode arsip agar data
                  histori tetap terjaga keasliannya. Anda dapat melihat seluruh kelas,
                  biodata siswa, atau mengunduh laporan Excel tahun ini.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/admin/kelas"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
              >
                <span>Lihat Data Kelas Arsip</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={selectActiveTahun}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <span>Kembali ke Tahun Aktif</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -bottom-16 h-60 w-60 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-blue-200">
                <Sparkles className="h-3.5 w-3.5" />
                Pemetaan & Distribusi Kelas • TA{' '}
                {selectedTahun?.nama_tahun_ajaran || ''}
              </span>
              <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">
                Jalankan Penjurusan Global
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-blue-100/85">
                Hitung skor akhir seluruh siswa Tahun Ajaran aktif berdasarkan bobot{' '}
                <strong>Nilai Rapor (50%)</strong>,{' '}
                <strong>Literasi (25%)</strong>, dan{' '}
                <strong>Numerasi (25%)</strong>. Peminatan berfungsi sebagai{' '}
                <strong>filter penjurusan 2 tahap</strong>: memprioritaskan{' '}
                <strong>Pilihan 1</strong> terlebih dahulu, lalu mengalokasikan sisa
                kuota ke <strong>Pilihan 2</strong>.
              </p>
              {readinessWarning && (
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-400/15 px-4 py-3 text-xs font-semibold text-amber-100">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>{readinessWarning}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={executing}
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-amber-500 px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-amber-500/30 transition hover:bg-amber-600 active:scale-[0.99] disabled:opacity-60"
              >
                {executing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Memproses Penjurusan...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    <span>Jalankan Penjurusan Global</span>
                  </>
                )}
              </button>
              <Link
                to="/admin/kelas"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <span>Lihat Semua Kelas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Execution Results Table */}
      {hasil && (
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Hasil Distribusi: {hasil.jurusan}
                </h3>
                <p className="text-xs text-slate-500">
                  Top 20 peringkat • Pilihan 1:{' '}
                  <strong className="text-emerald-700">
                    {hasil.diterima_pilihan_1 ?? '-'}
                  </strong>{' '}
                  • Pilihan 2:{' '}
                  <strong className="text-indigo-700">
                    {hasil.diterima_pilihan_2 ?? '-'}
                  </strong>{' '}
                  • Tertolak:{' '}
                  <strong className="text-rose-600">
                    {hasil.total_ditolak ?? 0}
                  </strong>{' '}
                  • Sisa kuota:{' '}
                  <strong className="text-slate-700">{hasil.kuota_tersedia}</strong>
                </p>
              </div>
            </div>
            <Link
              to="/admin/kelas"
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Lihat seluruh penempatan kelas →
            </Link>
          </div>

          {hasil.siswa_diterima && hasil.siswa_diterima.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Peringkat</th>
                    <th className="px-6 py-3.5">Nama Siswa</th>
                    <th className="px-6 py-3.5">Kelas Penempatan</th>
                    <th className="px-6 py-3.5">Jalur</th>
                    <th className="px-6 py-3.5 text-right">Skor Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hasil.siswa_diterima.map((item, idx) => (
                    <tr
                      key={`${item.nama}-${idx}`}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-800'
                              : idx === 1
                                ? 'bg-slate-200 text-slate-700'
                                : idx === 2
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-bold text-slate-900">
                        {item.nama}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                          {item.kelas}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            item.jalur_pilihan === 'Pilihan 2'
                              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                              : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                          }`}
                        >
                          {item.jalur_pilihan || 'Pilihan 1'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-bold text-blue-700">
                        {item.skor_akhir.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              Tidak ada siswa yang lolos atau kuota kelas belum diatur.
            </div>
          )}
        </section>
      )}

      <ConfirmModal
        open={confirmOpen}
        title="Jalankan Penjurusan Global?"
        description={`Sistem akan menghitung ulang skor akhir seluruh siswa pada Tahun Ajaran ${selectedTahun?.nama_tahun_ajaran || 'aktif'} dan mendistribusikan penempatan kelas sesuai kuota. Data arsip tahun ajaran lain tidak terpengaruh.`}
        confirmLabel="Ya, Jalankan Sekarang"
        variant="primary"
        loading={executing}
        onConfirm={handleEksekusi}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
