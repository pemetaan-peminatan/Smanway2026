import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  ArrowUpDown,
  Users,
  Loader2,
  Eye,
  GraduationCap,
  CalendarRange,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useTahunAjaran } from '../../context/TahunAjaranContext';
import { useToast } from '../../context/ToastContext';
import type { DetailKelasResponse, ProfilSiswaResponse } from '../../types/api';
import { StudentDetailModal } from '../../components/StudentDetailModal';

function parseAsalSekolah(raw?: string | null): {
  school: string;
  chosenMajor: string | null;
} {
  if (!raw) return { school: '-', chosenMajor: null };
  const parts = raw.split(/<br\s*\/?>/i);
  const school = parts[0]?.replace(/<[^>]+>/g, '').trim() || '-';
  let chosenMajor: string | null = null;
  if (parts.length > 1) {
    const clean = parts[1].replace(/<[^>]+>/g, '').trim();
    const match = clean.match(/Peminatan Yang di Pilih:\s*(.+)/i);
    chosenMajor = match ? match[1].trim() : clean;
  }
  return { school, chosenMajor };
}

export function AdminDetailKelasPage() {
  const { idKelas } = useParams<{ idKelas: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { selectedTahunId, refreshTahunList } = useTahunAjaran();

  const isDitolak = !idKelas || idKelas === 'ditolak' || idKelas === '-1';

  const [detail, setDetail] = useState<DetailKelasResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortByName, setSortByName] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [selectedStudent, setSelectedStudent] =
    useState<ProfilSiswaResponse | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const data = isDitolak
        ? await api.getSiswaDitolak(selectedTahunId)
        : await api.getSiswaPerKelas(Number(idKelas));
      setDetail(data);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat daftar siswa.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [idKelas, isDitolak, selectedTahunId, showToast]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const filteredAndSorted = useMemo(() => {
    const list = detail?.data_siswa ?? [];
    const q = search.trim().toLowerCase();

    const filtered = q
      ? list.filter(
          (s) =>
            (s.nama_lengkap || '').toLowerCase().includes(q) ||
            (s.nisn || '').toLowerCase().includes(q)
        )
      : list;

    return [...filtered].sort((a, b) => {
      if (sortByName) {
        return (a.nama_lengkap || '').localeCompare(b.nama_lengkap || '', 'id');
      }
      return (b.skor ?? 0) - (a.skor ?? 0);
    });
  }, [detail, search, sortByName]);

  const handleOpenStudent = async (nisn?: string | null) => {
    if (!nisn) return;
    setLoadingProfile(true);
    try {
      const profil = await api.getProfilSiswa(nisn);
      setSelectedStudent(profil);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat profil siswa.';
      showToast(msg, 'error');
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleUnlockSiswa = async (nisn: string) => {
    try {
      const res = await api.bukaKunciNilai(nisn);
      showToast(
        res.pesan || 'Berhasil membuka kunci nilai! Siswa bisa input kembali.',
        'success'
      );
      await Promise.all([loadDetail(), refreshTahunList()]);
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
      await Promise.all([loadDetail(), refreshTahunList()]);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal menghapus akun siswa.';
      showToast(msg, 'error');
    }
  };

  const handleToggleSort = () => {
    setSortByName((prev) => {
      const next = !prev;
      showToast(
        next ? 'Diurutkan: Abjad (A-Z)' : 'Diurutkan: Skor Akhir Tertinggi',
        'info'
      );
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate('/admin/kelas')}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-blue-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Daftar Kelas</span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {loading ? 'Memuat...' : detail?.nama_kelas || 'Detail Kelas'}
            </h1>
            {detail?.nama_tahun_ajaran && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  detail.is_tahun_aktif === false
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                <CalendarRange className="h-3.5 w-3.5" />
                TA {detail.nama_tahun_ajaran}
                {detail.is_tahun_aktif === false ? ' (Arsip)' : ''}
              </span>
            )}
          </div>
          <div className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
            <Users className="h-4 w-4 text-blue-600" />
            <span>Total: {detail?.jumlah_siswa ?? 0} Siswa</span>
          </div>
        </div>

        {/* Controls: Search + Sort */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter nama / NISN..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none sm:w-64"
            />
          </div>
          <button
            type="button"
            onClick={handleToggleSort}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowUpDown className="h-4 w-4 text-blue-600" />
            <span>
              {sortByName ? 'Urutan: Abjad (A-Z)' : 'Urutan: Skor Akhir'}
            </span>
          </button>
        </div>
      </div>

      {/* Table / List */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <GraduationCap className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-700">
              {search
                ? 'Tidak ada siswa yang sesuai dengan pencarian.'
                : 'Belum ada siswa di daftar ini.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3.5">No</th>
                  <th className="px-6 py-3.5">Siswa</th>
                  <th className="px-6 py-3.5">Asal Sekolah</th>
                  {isDitolak ? (
                    <th className="px-6 py-3.5">Pilihan 1 & 2</th>
                  ) : (
                    <th className="px-6 py-3.5">Jalur</th>
                  )}
                  <th className="px-6 py-3.5 text-right">Skor Akhir</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAndSorted.map((siswa, idx) => {
                  const parsed = parseAsalSekolah(siswa.asal_sekolah);
                  return (
                    <tr
                      key={`${siswa.nisn || idx}`}
                      onClick={() => handleOpenStudent(siswa.nisn)}
                      className="cursor-pointer transition hover:bg-blue-50/40"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">
                          {siswa.nama_lengkap || '-'}
                        </p>
                        <p className="text-xs text-slate-500">
                          NISN: {siswa.nisn || '-'}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {parsed.school}
                      </td>
                      {isDitolak ? (
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                              1. {siswa.pilihan_jurusan || parsed.chosenMajor || '-'}
                            </span>
                            {siswa.pilihan_jurusan_2 && (
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                                2. {siswa.pilihan_jurusan_2}
                              </span>
                            )}
                          </div>
                        </td>
                      ) : (
                        <td className="px-6 py-4">
                          {siswa.jalur_pilihan ? (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                siswa.jalur_pilihan === 'Pilihan 2'
                                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              }`}
                            >
                              {siswa.jalur_pilihan}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </td>
                      )}
                      <td className="px-6 py-4 text-right font-mono font-bold text-blue-700">
                        {siswa.skor != null ? siswa.skor.toFixed(4) : '0.0000'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenStudent(siswa.nisn);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-blue-600 hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Loading overlay when fetching student biodata */}
      {loadingProfile && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/20 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-xl">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <span className="text-sm font-bold text-slate-700">
              Memuat biodata siswa...
            </span>
          </div>
        </div>
      )}

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        onUnlock={handleUnlockSiswa}
        onDelete={handleDeleteSiswa}
      />
    </div>
  );
}
