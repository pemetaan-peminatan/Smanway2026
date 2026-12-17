import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  LogOut,
  Shield,
  Download,
  CheckCircle2,
  Loader2,
  CalendarPlus,
  History,
  Eye,
  Archive,
  Sparkles,
  Check,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTahunAjaran } from '../../context/TahunAjaranContext';
import { useToast } from '../../context/ToastContext';
import type { TahunAjaranSummary } from '../../types/api';
import { ConfirmModal } from '../../components/ConfirmModal';

function suggestNextAcademicYear(currentName?: string): string {
  if (!currentName) return '2027/2028';
  const match = currentName.match(/(\d{4})\s*\/\s*(\d{4})/);
  if (match) {
    const start = Number(match[1]) + 1;
    const end = Number(match[2]) + 1;
    return `${start}/${end}`;
  }
  return '';
}

export function AdminProfilePage() {
  const { session, logout } = useAuth();
  const {
    tahunList,
    activeTahun,
    selectedTahun,
    loadingTahun,
    setSelectedTahunId,
    refreshTahunList,
  } = useTahunAjaran();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Create new Academic Year form state
  const [namaTahunBaru, setNamaTahunBaru] = useState('');
  const [salinKelas, setSalinKelas] = useState(true);
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [creatingYear, setCreatingYear] = useState(false);

  // Activate existing year state
  const [activateTarget, setActivateTarget] =
    useState<TahunAjaranSummary | null>(null);
  const [activating, setActivating] = useState(false);

  // Reset selected year state
  const [hapusKelasSaatReset, setHapusKelasSaatReset] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resettingYear, setResettingYear] = useState(false);

  // Delete archived year state
  const [deleteYearTarget, setDeleteYearTarget] =
    useState<TahunAjaranSummary | null>(null);
  const [deletingYear, setDeletingYear] = useState(false);

  // Download state (tracks which tahun_ajaran_id is currently downloading)
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  useEffect(() => {
    if (activeTahun?.nama_tahun_ajaran) {
      setNamaTahunBaru(suggestNextAcademicYear(activeTahun.nama_tahun_ajaran));
    }
  }, [activeTahun?.nama_tahun_ajaran]);

  const handleDownloadLaporan = async (tahunId?: number | null) => {
    const targetId = tahunId ?? selectedTahun?.id_tahun_ajaran ?? 0;
    setDownloadingId(targetId);
    try {
      const { blob, filename } = await api.downloadExportLaporan(
        tahunId ?? selectedTahun?.id_tahun_ajaran
      );
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Laporan ${filename} berhasil diunduh!`, 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal mengunduh laporan Excel.';
      showToast(msg, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenCreateConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (!namaTahunBaru.trim() || namaTahunBaru.trim().length < 4) {
      showToast(
        'Masukkan nama tahun ajaran yang valid (contoh: 2027/2028).',
        'error'
      );
      return;
    }
    setConfirmCreateOpen(true);
  };

  const handleConfirmCreateYear = async () => {
    setCreatingYear(true);
    try {
      const res = await api.buatTahunAjaranBaru({
        nama_tahun_ajaran: namaTahunBaru.trim(),
        salin_struktur_kelas: salinKelas,
      });
      showToast(
        res.pesan || 'Tahun ajaran baru berhasil dibuat dan diaktifkan!',
        'success'
      );
      setConfirmCreateOpen(false);
      await refreshTahunList(res.tahun_ajaran.id_tahun_ajaran);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal membuat tahun ajaran baru.';
      showToast(msg, 'error');
    } finally {
      setCreatingYear(false);
    }
  };

  const handleConfirmActivate = async () => {
    if (!activateTarget) return;
    setActivating(true);
    try {
      const res = await api.aktifkanTahunAjaran(activateTarget.id_tahun_ajaran);
      showToast(res.pesan || 'Tahun ajaran berhasil diaktifkan.', 'success');
      setActivateTarget(null);
      await refreshTahunList(activateTarget.id_tahun_ajaran);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal mengaktifkan tahun ajaran.';
      showToast(msg, 'error');
    } finally {
      setActivating(false);
    }
  };

  const handleConfirmResetYear = async () => {
    if (!selectedTahun) return;
    setResettingYear(true);
    try {
      const res = await api.resetTahunAjaran(selectedTahun.id_tahun_ajaran, {
        hapus_kelas: hapusKelasSaatReset,
      });
      showToast(
        res.pesan ||
          `Data Tahun Ajaran ${selectedTahun.nama_tahun_ajaran} berhasil direset.`,
        'success'
      );
      setResetConfirmOpen(false);
      setHapusKelasSaatReset(false);
      await refreshTahunList(selectedTahun.id_tahun_ajaran);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal mereset data tahun ajaran.';
      showToast(msg, 'error');
    } finally {
      setResettingYear(false);
    }
  };

  const handleConfirmDeleteYear = async () => {
    if (!deleteYearTarget) return;
    setDeletingYear(true);
    try {
      const res = await api.hapusTahunAjaran(deleteYearTarget.id_tahun_ajaran);
      showToast(
        res.pesan ||
          `Arsip Tahun Ajaran ${deleteYearTarget.nama_tahun_ajaran} berhasil dihapus.`,
        'success'
      );
      const deletedWasSelected =
        selectedTahun?.id_tahun_ajaran === deleteYearTarget.id_tahun_ajaran;
      setDeleteYearTarget(null);
      await refreshTahunList(
        deletedWasSelected ? activeTahun?.id_tahun_ajaran : undefined
      );
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal menghapus arsip tahun ajaran.';
      showToast(msg, 'error');
    } finally {
      setDeletingYear(false);
    }
  };

  const handleInspectHistory = (ta: TahunAjaranSummary) => {
    setSelectedTahunId(ta.id_tahun_ajaran);
    showToast(
      `Menampilkan data Tahun Ajaran ${ta.nama_tahun_ajaran}`,
      'info'
    );
    navigate('/admin/kelas');
  };

  const handleLogout = () => {
    logout();
    showToast('Admin berhasil logout', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Tahun Ajaran, Arsip Histori & Laporan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Buat periode tahun ajaran baru tanpa menghapus data lama, tinjau arsip
          histori, dan unduh laporan Excel per tahun ajaran.
        </p>
      </div>

      {/* Admin Info Card */}
      <section className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg">
            <Shield className="h-7 w-7" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              Administrator Aktif
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900">
              Username: {session?.nisn}
            </h2>
            <p className="text-xs text-slate-500">
              SMAN 1 Wanayasa • Tahun Ajaran Aktif:{' '}
              <strong className="text-slate-700">
                {activeTahun?.nama_tahun_ajaran || '-'}
              </strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout Admin</span>
        </button>
      </section>

      {/* Card 1: Buat Data Tahun Ajaran Baru (Replaces Destructive Reset!) */}
      <section className="rounded-3xl border border-blue-200/90 bg-gradient-to-br from-white via-white to-blue-50/40 p-6 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/20">
            <CalendarPlus className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-extrabold text-slate-900">
              Buat Data Tahun Ajaran Baru
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Buka periode pemetaan peminatan baru untuk angkatan berikutnya.
              Seluruh data siswa, nilai, kelas, dan hasil pemetaan tahun ajaran{' '}
              <strong>{activeTahun?.nama_tahun_ajaran || 'sebelumnya'}</strong>{' '}
              <strong>tidak akan dihapus</strong> — otomatis tersimpan sebagai
              arsip histori di database dan tetap dapat diakses kapan saja.
            </p>

            <form
              onSubmit={handleOpenCreateConfirm}
              className="mt-5 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="tahun-ajaran-baru"
                    className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
                  >
                    Nama Tahun Ajaran Baru
                  </label>
                  <input
                    id="tahun-ajaran-baru"
                    type="text"
                    value={namaTahunBaru}
                    onChange={(e) => setNamaTahunBaru(e.target.value)}
                    placeholder="Contoh: 2027/2028"
                    disabled={creatingYear}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creatingYear}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Buat & Aktifkan</span>
                </button>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={salinKelas}
                  onChange={(e) => setSalinKelas(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  <strong className="text-slate-900">
                    Salin struktur kelas & kuota
                  </strong>{' '}
                  dari Tahun Ajaran {activeTahun?.nama_tahun_ajaran || 'aktif'}{' '}
                  (mulai dengan 0 siswa agar tidak perlu mengetik ulang semua nama
                  kelas).
                </span>
              </label>
            </form>
          </div>
        </div>
      </section>

      {/* Card 2: Riwayat Semua Tahun Ajaran */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Riwayat Tahun Ajaran ({tahunList.length})
              </h3>
              <p className="text-xs text-slate-500">
                Klik &ldquo;Lihat Histori&rdquo; untuk meninjau kelas & siswa atau
                unduh rekap Excel tiap angkatan.
              </p>
            </div>
          </div>
        </div>

        {loadingTahun && tahunList.length === 0 ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="space-y-3">
            {tahunList.map((ta) => {
              const isSelected =
                selectedTahun?.id_tahun_ajaran === ta.id_tahun_ajaran;
              const isDownloadingThis = downloadingId === ta.id_tahun_ajaran;

              return (
                <div
                  key={ta.id_tahun_ajaran}
                  className={`flex flex-col gap-4 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                    ta.is_active
                      ? 'border-blue-200 bg-blue-50/35'
                      : isSelected
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-slate-900">
                        Tahun Ajaran {ta.nama_tahun_ajaran}
                      </span>
                      {ta.is_active ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          <Check className="h-3 w-3" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          <Archive className="h-3 w-3" />
                          Arsip Histori
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                          Sedang Ditampilkan
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-500">
                      <span>
                        <strong className="text-slate-700">
                          {ta.jumlah_siswa}
                        </strong>{' '}
                        Siswa
                      </span>
                      <span>
                        <strong className="text-slate-700">
                          {ta.jumlah_kelas}
                        </strong>{' '}
                        Kelas
                      </span>
                      <span>
                        <strong className="text-emerald-700">
                          {ta.jumlah_diterima}
                        </strong>{' '}
                        Diterima
                      </span>
                      {(ta.jumlah_ditolak ?? 0) > 0 && (
                        <span>
                          <strong className="text-rose-600">
                            {ta.jumlah_ditolak}
                          </strong>{' '}
                          Tertolak
                        </span>
                      )}
                      <span>
                        Kuota:{' '}
                        <strong className="text-slate-700">
                          {ta.total_kuota}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleInspectHistory(ta)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Lihat Histori</span>
                    </button>

                    <button
                      type="button"
                      disabled={isDownloadingThis}
                      onClick={() => handleDownloadLaporan(ta.id_tahun_ajaran)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                    >
                      {isDownloadingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>Excel</span>
                    </button>

                    {!ta.is_active && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActivateTarget(ta)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                        >
                          <span>Aktifkan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteYearTarget(ta)}
                          title={`Hapus Arsip TA ${ta.nama_tahun_ajaran}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Card 3: Quick Export Excel for Selected Year */}
      <section className="rounded-3xl border border-emerald-200/90 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-900">
              Unduh Laporan Lengkap — TA{' '}
              {selectedTahun?.nama_tahun_ajaran || '-'} (.xlsx)
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Ekspor seluruh data siswa, hasil pemetaan, pembagian per jurusan & kelas,
              serta daftar akun siswa pada tahun ajaran yang sedang dipilih ke
              format Microsoft Excel multi-sheet.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                'Data Mentah',
                'Data Setelah Diolah',
                'Sheet per Jurusan',
                'Sheet per Kelas',
                'Daftar Akun Siswa',
              ].map((sheet) => (
                <span
                  key={sheet}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {sheet}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                handleDownloadLaporan(selectedTahun?.id_tahun_ajaran)
              }
              disabled={downloadingId !== null}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {downloadingId === selectedTahun?.id_tahun_ajaran ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyiapkan Excel...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>
                    Unduh Laporan Excel ({selectedTahun?.nama_tahun_ajaran || ''})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Card 4: Danger Zone — Reset Tahun Ajaran */}
      {selectedTahun && (
        <section className="rounded-3xl border border-rose-200/90 bg-gradient-to-br from-white via-white to-rose-50/40 p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <RotateCcw className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 uppercase">
                Zona Berbahaya
              </span>
              <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
                Reset Data Tahun Ajaran {selectedTahun.nama_tahun_ajaran}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Menghapus permanen seluruh{' '}
                <strong>{selectedTahun.jumlah_siswa} akun & data siswa</strong>,
                nilai akademik, dan penempatan kelas pada Tahun Ajaran{' '}
                <strong>{selectedTahun.nama_tahun_ajaran}</strong> agar periode ini
                kembali bersih seperti awal. Akun Admin dan data arsip tahun ajaran
                lain <strong>tidak terpengaruh</strong>.
              </p>

              <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-rose-200/70 bg-white px-3.5 py-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={hapusKelasSaatReset}
                  onChange={(e) => setHapusKelasSaatReset(e.target.checked)}
                  disabled={resettingYear}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>
                  <strong className="text-slate-900">
                    Juga hapus seluruh daftar kelas & kuota (
                    {selectedTahun.jumlah_kelas} kelas)
                  </strong>{' '}
                  pada Tahun Ajaran {selectedTahun.nama_tahun_ajaran}. Kosongkan
                  centang jika ingin mempertahankan susunan kelas yang sudah dibuat.
                </span>
              </label>

              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                disabled={resettingYear}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700 disabled:opacity-60"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  Reset Tahun Ajaran {selectedTahun.nama_tahun_ajaran}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Confirm Create New Year Modal */}
      <ConfirmModal
        open={confirmCreateOpen}
        title={`Buat Tahun Ajaran ${namaTahunBaru.trim()}?`}
        description={`Tahun ajaran ${activeTahun?.nama_tahun_ajaran || 'saat ini'} akan otomatis disimpan sebagai arsip histori (data tidak dihapus), dan pendaftaran siswa baru akan masuk ke Tahun Ajaran ${namaTahunBaru.trim()}.${
          salinKelas
            ? ' Struktur kelas & kuota sebelumnya akan ikut disalin.'
            : ''
        }`}
        confirmLabel="Ya, Buat Tahun Ajaran Baru"
        variant="primary"
        loading={creatingYear}
        onConfirm={handleConfirmCreateYear}
        onCancel={() => setConfirmCreateOpen(false)}
      />

      {/* Confirm Activate Existing Year Modal */}
      <ConfirmModal
        open={activateTarget !== null}
        title={`Aktifkan Tahun Ajaran ${activateTarget?.nama_tahun_ajaran || ''}?`}
        description={`Tahun ajaran ${activateTarget?.nama_tahun_ajaran || ''} akan menjadi periode aktif untuk pendaftaran siswa baru, pengisian nilai, dan proses penjurusan. Data tahun ajaran lain tetap tersimpan aman sebagai arsip.`}
        confirmLabel="Ya, Jadikan Aktif"
        variant="warning"
        loading={activating}
        onConfirm={handleConfirmActivate}
        onCancel={() => setActivateTarget(null)}
      />

      {/* Confirm Reset Selected Year Modal */}
      <ConfirmModal
        open={resetConfirmOpen && selectedTahun !== null}
        title={`Reset Tahun Ajaran ${selectedTahun?.nama_tahun_ajaran || ''}?`}
        description={`Tindakan ini akan menghapus permanen seluruh ${selectedTahun?.jumlah_siswa ?? 0} akun & data siswa${
          hapusKelasSaatReset
            ? ` beserta ${selectedTahun?.jumlah_kelas ?? 0} kelas & kuota`
            : ' (struktur kelas & kuota tetap disimpan)'
        } pada Tahun Ajaran ${selectedTahun?.nama_tahun_ajaran || ''}. Pastikan Anda sudah mengunduh cadangan Excel jika data masih diperlukan.`}
        confirmLabel="Ya, Reset Sekarang"
        cancelLabel="Batal"
        confirmTextRequired="RESET"
        variant="danger"
        loading={resettingYear}
        onConfirm={handleConfirmResetYear}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Confirm Delete Archived Year Modal */}
      <ConfirmModal
        open={deleteYearTarget !== null}
        title={`Hapus Arsip TA ${deleteYearTarget?.nama_tahun_ajaran || ''}?`}
        description={`Seluruh arsip Tahun Ajaran ${deleteYearTarget?.nama_tahun_ajaran || ''} termasuk ${deleteYearTarget?.jumlah_siswa ?? 0} akun & data siswa serta ${deleteYearTarget?.jumlah_kelas ?? 0} kelas di dalamnya akan dihapus permanen.`}
        confirmLabel="Ya, Hapus Permanen"
        cancelLabel="Batal"
        confirmTextRequired="HAPUS"
        variant="danger"
        loading={deletingYear}
        onConfirm={handleConfirmDeleteYear}
        onCancel={() => setDeleteYearTarget(null)}
      />
    </div>
  );
}
