import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  AlertTriangle,
  School,
  Users,
  ChevronRight,
  Loader2,
  X,
  RefreshCw,
  CalendarRange,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useTahunAjaran } from '../../context/TahunAjaranContext';
import { useToast } from '../../context/ToastContext';
import {
  JURUSAN_OPTIONS,
  type KelasResponse,
  type ProfilSiswaResponse,
} from '../../types/api';
import { StatusBadge } from '../../components/StatusBadge';
import { StudentDetailModal } from '../../components/StudentDetailModal';

export function AdminKelasPage() {
  const { showToast } = useToast();
  const {
    selectedTahun,
    selectedTahunId,
    isViewingArchive,
    refreshTahunList,
  } = useTahunAjaran();

  const [daftarKelas, setDaftarKelas] = useState<KelasResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJurusanFilter, setSelectedJurusanFilter] =
    useState<string>('ALL');

  // Global search
  const [searchQuery, setSearchQuery] = useState('');
  const [cariSemuaTahun, setCariSemuaTahun] = useState(false);
  const [showingAllAccounts, setShowingAllAccounts] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<
    ProfilSiswaResponse[] | null
  >(null);
  const [selectedStudent, setSelectedStudent] =
    useState<ProfilSiswaResponse | null>(null);

  const loadKelas = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDaftarKelas(selectedTahunId);
      setDaftarKelas(data);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat daftar kelas.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedTahunId, showToast]);

  useEffect(() => {
    setSearchResults(null);
    setSelectedJurusanFilter('ALL');
    loadKelas();
  }, [loadKelas]);

  const filteredKelas = useMemo(() => {
    if (selectedJurusanFilter === 'ALL') return daftarKelas;
    return daftarKelas.filter(
      (k) =>
        k.nama_peminatan?.toUpperCase() === selectedJurusanFilter.toUpperCase()
    );
  }, [daftarKelas, selectedJurusanFilter]);

  const countByJurusan = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const k of daftarKelas) {
      const key = (k.nama_peminatan || '').toUpperCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [daftarKelas]);

  const jumlahDitolak = selectedTahun?.jumlah_ditolak ?? 0;

  const handleGlobalSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setShowingAllAccounts(false);
      return;
    }

    setSearching(true);
    setShowingAllAccounts(false);
    try {
      const results = await api.cariSiswaGlobal(q, {
        tahunAjaranId: selectedTahunId,
        semuaTahun: cariSemuaTahun,
      });
      setSearchResults(results);
      if (results.length === 0) {
        showToast('Siswa tidak ditemukan.', 'info');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal mencari siswa.';
      showToast(msg, 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleLoadAllAccounts = async () => {
    setSearching(true);
    setShowingAllAccounts(true);
    try {
      const results = await api.cariSiswaGlobal(searchQuery.trim(), {
        tahunAjaranId: selectedTahunId,
        semuaTahun: cariSemuaTahun,
        tampilkanSemua: true,
      });
      setSearchResults(results);
      if (results.length === 0) {
        showToast('Belum ada akun siswa terdaftar pada tahun ajaran ini.', 'info');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat daftar akun siswa.';
      showToast(msg, 'error');
    } finally {
      setSearching(false);
    }
  };

  const refreshSearchResultsIfOpen = async () => {
    if (searchResults === null) return;
    if (showingAllAccounts) {
      const refreshed = await api.cariSiswaGlobal(searchQuery.trim(), {
        tahunAjaranId: selectedTahunId,
        semuaTahun: cariSemuaTahun,
        tampilkanSemua: true,
      });
      setSearchResults(refreshed);
    } else if (searchQuery.trim()) {
      const refreshed = await api.cariSiswaGlobal(searchQuery.trim(), {
        tahunAjaranId: selectedTahunId,
        semuaTahun: cariSemuaTahun,
      });
      setSearchResults(refreshed);
    }
  };

  const handleUnlockSiswa = async (nisn: string) => {
    try {
      const res = await api.bukaKunciNilai(nisn);
      showToast(
        res.pesan || 'Berhasil membuka kunci nilai! Siswa bisa input kembali.',
        'success'
      );
      await Promise.all([loadKelas(), refreshTahunList()]);
      await refreshSearchResultsIfOpen();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal membuka kunci data.';
      showToast(msg, 'error');
    }
  };

  const handleDeleteSiswa = async (nisn: string) => {
    try {
      const res = await api.hapusSiswa(nisn);
      showToast(
        res.pesan || 'Akun dan data siswa berhasil dihapus permanen.',
        'success'
      );
      await Promise.all([loadKelas(), refreshTahunList()]);
      await refreshSearchResultsIfOpen();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal menghapus akun siswa.';
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Data Kelas & Pencarian Siswa
            </h1>
            {selectedTahun && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  isViewingArchive
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                <CalendarRange className="h-3.5 w-3.5" />
                TA {selectedTahun.nama_tahun_ajaran}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">
            Cari siswa atau pilih kelas untuk meninjau daftar peserta didik.
          </p>
        </div>
        <button
          type="button"
          onClick={loadKelas}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Perbarui</span>
        </button>
      </div>

      {/* Global Student Search Bar */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <form onSubmit={handleGlobalSearch} className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari siswa berdasarkan Nama Lengkap, NISN, atau NIS..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-10 pl-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults(null);
                  }}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={searching}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 sm:flex-none"
              >
                {searching && !showingAllAccounts ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mencari...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>Cari Siswa</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={searching}
                onClick={handleLoadAllAccounts}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-60"
              >
                {searching && showingAllAccounts ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Users className="h-4 w-4" />
                )}
                <span>Semua Akun</span>
              </button>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={cariSemuaTahun}
              onChange={(e) => setCariSemuaTahun(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>
              Cari di seluruh histori tahun ajaran (tidak hanya TA{' '}
              {selectedTahun?.nama_tahun_ajaran || 'terpilih'})
            </span>
          </label>
        </form>

        {/* Global Search Results */}
        {searchResults !== null && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                {showingAllAccounts
                  ? `Semua Akun Siswa Terdaftar (${searchResults.length})`
                  : `Hasil Pencarian (${searchResults.length})`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchResults(null);
                  setShowingAllAccounts(false);
                }}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700"
              >
                Tutup hasil
              </button>
            </div>

            {searchResults.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">
                {showingAllAccounts
                  ? 'Belum ada akun siswa terdaftar pada tahun ajaran ini.'
                  : `Tidak ada siswa yang cocok dengan kata kunci "${searchQuery}".`}
              </p>
            ) : (
              <div className="grid max-h-[420px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {searchResults.map((siswa) => (
                  <button
                    key={siswa.nisn}
                    type="button"
                    onClick={() => setSelectedStudent(siswa)}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-left transition hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {siswa.nama_lengkap}
                        </p>
                        {siswa.nama_tahun_ajaran && (
                          <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            {siswa.nama_tahun_ajaran}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">NISN: {siswa.nisn}</p>
                      <div className="mt-1.5">
                        <StatusBadge
                          status={siswa.status_validasi_nilai}
                          size="sm"
                        />
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rejected Students Card */}
      <Link
        to="/admin/kelas/ditolak"
        className="group flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 to-orange-50/60 p-5 shadow-xs transition hover:border-rose-300 hover:shadow-md"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 transition group-hover:bg-rose-600 group-hover:text-white">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-rose-950">
                Daftar Siswa Tertolak / Kuota Penuh (TA{' '}
                {selectedTahun?.nama_tahun_ajaran || '-'})
              </h2>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  jumlahDitolak > 0
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {jumlahDitolak} Siswa
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-rose-700/80">
              Lihat siswa yang belum tertampung di jurusan pilihannya pada tahun
              ajaran ini.
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-rose-500 transition group-hover:translate-x-1" />
      </Link>

      {/* Class Cards Grid */}
      <div>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-800">
            Daftar Kelas ({filteredKelas.length}
            {selectedJurusanFilter !== 'ALL' ? ` dari ${daftarKelas.length}` : ''})
          </h2>

          {daftarKelas.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedJurusanFilter('ALL')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  selectedJurusanFilter === 'ALL'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Semua ({daftarKelas.length})
              </button>
              {JURUSAN_OPTIONS.map((j) => {
                const count = countByJurusan[j.nama] ?? 0;
                if (count === 0) return null;
                const active = selectedJurusanFilter === j.nama;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => setSelectedJurusanFilter(j.nama)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {j.nama} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white py-20">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
          </div>
        ) : daftarKelas.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <School className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-bold text-slate-700">
              Belum Ada Data Kelas pada TA{' '}
              {selectedTahun?.nama_tahun_ajaran || '-'}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {isViewingArchive
                ? 'Tidak ada kelas yang tercatat pada tahun ajaran arsip ini.'
                : 'Atur jurusan dan kuota kelas terlebih dahulu di menu Pengaturan Kuota.'}
            </p>
            {!isViewingArchive && (
              <Link
                to="/admin/kuota"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                Atur Kuota Sekarang
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredKelas.map((kelas) => {
              const pct =
                kelas.kuota_maksimal > 0
                  ? Math.min(
                      100,
                      Math.round((kelas.terisi / kelas.kuota_maksimal) * 100)
                    )
                  : 0;
              const isFull =
                kelas.terisi >= kelas.kuota_maksimal && kelas.kuota_maksimal > 0;

              return (
                <Link
                  key={kelas.id_kelas}
                  to={`/admin/kelas/${kelas.id_kelas}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                        <School className="h-5 w-5" />
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {kelas.nama_peminatan && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                            {kelas.nama_peminatan}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            isFull
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {pct}% Terisi
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                      {kelas.nama_kelas}
                    </h3>

                    <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Users className="h-3.5 w-3.5" />
                      <span>
                        {kelas.terisi} / {kelas.kuota_maksimal} Siswa
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs font-bold text-blue-600">
                      <span>Lihat daftar siswa</span>
                      <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        onUnlock={handleUnlockSiswa}
        onDelete={handleDeleteSiswa}
      />
    </div>
  );
}
