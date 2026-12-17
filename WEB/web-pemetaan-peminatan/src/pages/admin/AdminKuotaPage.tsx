import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  Sliders,
  School,
  AlertCircle,
  Archive,
  Info,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useTahunAjaran } from '../../context/TahunAjaranContext';
import { useToast } from '../../context/ToastContext';
import {
  JURUSAN_OPTIONS,
  type InputKelas,
  type KelasResponse,
} from '../../types/api';
import { ConfirmModal } from '../../components/ConfirmModal';

interface KelasRow {
  id: number;
  nama_kelas: string;
  kuota_kelas: string;
}

export function AdminKuotaPage() {
  const { showToast } = useToast();
  const {
    selectedTahun,
    selectedTahunId,
    isViewingArchive,
    selectActiveTahun,
    refreshTahunList,
  } = useTahunAjaran();

  const [jurusan, setJurusan] = useState('');
  const [rows, setRows] = useState<KelasRow[]>([
    { id: 1, nama_kelas: '', kuota_kelas: '' },
    { id: 2, nama_kelas: '', kuota_kelas: '' },
  ]);
  const [saving, setSaving] = useState(false);

  const [existingKelas, setExistingKelas] = useState<KelasResponse[]>([]);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [loadedFromExistingCount, setLoadedFromExistingCount] = useState(0);
  const [pendingDaftarKelas, setPendingDaftarKelas] = useState<
    InputKelas[] | null
  >(null);

  const loadExisting = useCallback(async () => {
    setLoadingExisting(true);
    try {
      const data = await api.getDaftarKelas(selectedTahunId);
      setExistingKelas(data);
    } catch {
      // ignore
    } finally {
      setLoadingExisting(false);
    }
  }, [selectedTahunId]);

  useEffect(() => {
    loadExisting();
  }, [loadExisting]);

  const selectJurusanWithPrefill = (namaJurusan: string) => {
    setJurusan(namaJurusan);
    if (!namaJurusan) {
      setLoadedFromExistingCount(0);
      setRows([
        { id: Date.now(), nama_kelas: '', kuota_kelas: '' },
        { id: Date.now() + 1, nama_kelas: '', kuota_kelas: '' },
      ]);
      return;
    }

    const matched = existingKelas.filter(
      (k) => k.nama_peminatan?.toUpperCase() === namaJurusan.toUpperCase()
    );

    if (matched.length > 0) {
      setLoadedFromExistingCount(matched.length);
      setRows(
        matched.map((k, i) => ({
          id: Date.now() + i,
          nama_kelas: k.nama_kelas,
          kuota_kelas: String(k.kuota_maksimal),
        }))
      );
    } else {
      setLoadedFromExistingCount(0);
      setRows([
        { id: Date.now(), nama_kelas: '', kuota_kelas: '' },
        { id: Date.now() + 1, nama_kelas: '', kuota_kelas: '' },
      ]);
    }
  };

  const existingForSelectedJurusan = jurusan
    ? existingKelas.filter(
        (k) => k.nama_peminatan?.toUpperCase() === jurusan.toUpperCase()
      )
    : [];
  const placedCountForSelectedJurusan = existingForSelectedJurusan.reduce(
    (sum, k) => sum + k.terisi,
    0
  );

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: Date.now(), nama_kelas: '', kuota_kelas: '' },
    ]);
  };

  const removeRow = (id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const updateRow = (
    id: number,
    field: 'nama_kelas' | 'kuota_kelas',
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const totalKuotaPreview = rows.reduce((sum, r) => {
    const val = Number.parseInt(r.kuota_kelas, 10);
    return sum + (Number.isNaN(val) || val < 0 ? 0 : val);
  }, 0);

  const executeSaveKuota = async (daftarKelas: InputKelas[]) => {
    setSaving(true);
    try {
      const res = await api.setupPeminatan({
        nama_peminatan: jurusan,
        daftar_kelas: daftarKelas,
      });
      setPendingDaftarKelas(null);
      showToast(res.pesan || 'Kuota berhasil diperbarui!', 'success');
      setLoadedFromExistingCount(daftarKelas.length);
      await Promise.all([loadExisting(), refreshTahunList()]);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal menyimpan pengaturan kuota.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isViewingArchive) return;

    if (!jurusan) {
      showToast('Harap pilih jurusan / peminatan terlebih dahulu!', 'error');
      return;
    }

    const firstRow = rows[0];
    const firstKuota = Number.parseInt(firstRow.kuota_kelas, 10);
    if (
      !firstRow.nama_kelas.trim() ||
      Number.isNaN(firstKuota) ||
      firstKuota <= 0
    ) {
      showToast(
        'Data Kelas Utama (1) wajib diisi dengan nama kelas & kuota > 0!',
        'error'
      );
      return;
    }

    const daftarKelas: InputKelas[] = [];
    for (const row of rows) {
      const nama = row.nama_kelas.trim();
      const kuota = Number.parseInt(row.kuota_kelas, 10);
      if (nama && !Number.isNaN(kuota) && kuota > 0) {
        daftarKelas.push({ nama_kelas: nama, kuota_kelas: kuota });
      }
    }

    if (placedCountForSelectedJurusan > 0) {
      setPendingDaftarKelas(daftarKelas);
      return;
    }

    await executeSaveKuota(daftarKelas);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Pengaturan Kuota Peminatan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atur daftar kelas dan kapasitas maksimal siswa untuk Tahun Ajaran{' '}
          <strong className="text-slate-700">
            {selectedTahun?.nama_tahun_ajaran || '-'}
          </strong>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Form Card (or Read-only Archive Notice) */}
        {isViewingArchive ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-xs lg:col-span-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Archive className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900">
              Kuota Tahun Ajaran {selectedTahun?.nama_tahun_ajaran} Diarsipkan
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Pengaturan kuota kelas pada tahun ajaran arsip bersifat hanya baca.
              Anda tetap dapat melihat rincian kuota historis di panel samping, atau
              kembali ke tahun ajaran aktif untuk mengatur kelas baru.
            </p>
            <button
              type="button"
              onClick={selectActiveTahun}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Kembali ke Tahun Ajaran Aktif
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-3"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Konfigurasi Jurusan & Kelas (TA{' '}
                  {selectedTahun?.nama_tahun_ajaran || ''})
                </h2>
                <p className="text-xs text-slate-500">
                  Hanya mengubah daftar kelas untuk tahun ajaran aktif
                </p>
              </div>
            </div>

            {/* Jurusan Picker */}
            <div>
              <label
                htmlFor="select-jurusan"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                Pilih Jurusan / Peminatan
              </label>
              <select
                id="select-jurusan"
                value={jurusan}
                onChange={(e) => selectJurusanWithPrefill(e.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-bold text-slate-900 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
              >
                <option value="">-- Pilih Peminatan --</option>
                {JURUSAN_OPTIONS.map((j) => (
                  <option key={j.id} value={j.nama}>
                    {j.nama}
                  </option>
                ))}
              </select>
              {jurusan && loadedFromExistingCount > 0 && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs font-medium text-blue-800">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>
                    Memuat <strong>{loadedFromExistingCount} kelas</strong> yang
                    sudah tersimpan untuk <strong>{jurusan}</strong>. Anda dapat
                    mengubah kuota, menambah, atau menghapus baris kelas di bawah.
                  </span>
                </div>
              )}
            </div>

            {/* Dynamic Class Rows */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                  Daftar Kelas
                </label>
                <button
                  type="button"
                  onClick={addRow}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Kelas</span>
                </button>
              </div>

              {rows.map((row, idx) => (
                <div
                  key={row.id}
                  className={`rounded-2xl border p-4 ${
                    idx === 0
                      ? 'border-blue-200 bg-blue-50/30'
                      : 'border-slate-200/80 bg-slate-50/60'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span
                      className={`text-xs font-bold ${
                        idx === 0 ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      {idx === 0
                        ? 'Kelas Utama (Wajib)'
                        : `Kelas Tambahan ${idx + 1} (Opsional)`}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Hapus kelas"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={row.nama_kelas}
                        onChange={(e) =>
                          updateRow(row.id, 'nama_kelas', e.target.value)
                        }
                        placeholder={
                          idx === 0
                            ? 'Nama Kelas (Cth: 11 F 1)'
                            : `Nama Kelas ${idx + 1}`
                        }
                        disabled={saving}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        min={1}
                        value={row.kuota_kelas}
                        onChange={(e) =>
                          updateRow(row.id, 'kuota_kelas', e.target.value)
                        }
                        placeholder="Kuota (Cth: 36)"
                        disabled={saving}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Estimasi Total Kuota ({jurusan || 'Jurusan belum dipilih'}):
              </span>
              <span className="text-lg font-extrabold text-slate-900">
                {totalKuotaPreview} Siswa
              </span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:bg-amber-600 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan Pengaturan...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Simpan Pengaturan Kuota</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Current Active Classes Side Panel */}
        <aside className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <School className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Kelas TA {selectedTahun?.nama_tahun_ajaran || '-'}
              </h2>
              <p className="text-xs text-slate-500">
                {existingKelas.length} kelas tersimpan
                {!isViewingArchive && existingKelas.length > 0
                  ? ' • Klik untuk edit'
                  : ''}
              </p>
            </div>
          </div>

          {loadingExisting ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : existingKelas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-600">
                Belum ada kelas diatur
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {isViewingArchive
                  ? 'Tidak ada kelas tercatat pada tahun ajaran arsip ini.'
                  : 'Tambahkan kelas dan kuota melalui form di samping.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {existingKelas.map((k) => {
                const pct =
                  k.kuota_maksimal > 0
                    ? Math.min(
                        100,
                        Math.round((k.terisi / k.kuota_maksimal) * 100)
                      )
                    : 0;
                const isSelectedMajor =
                  Boolean(jurusan) &&
                  k.nama_peminatan?.toUpperCase() === jurusan.toUpperCase();
                return (
                  <button
                    key={k.id_kelas}
                    type="button"
                    disabled={isViewingArchive || !k.nama_peminatan}
                    onClick={() =>
                      k.nama_peminatan &&
                      selectJurusanWithPrefill(k.nama_peminatan)
                    }
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      isSelectedMajor
                        ? 'border-blue-400 bg-blue-50/70 ring-2 ring-blue-500/15'
                        : 'border-slate-100 bg-slate-50/70 hover:border-blue-200 hover:bg-blue-50/30'
                    } disabled:cursor-default disabled:hover:border-slate-100 disabled:hover:bg-slate-50/70`}
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-bold text-slate-900">
                          {k.nama_kelas}
                        </span>
                        {k.nama_peminatan && (
                          <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                            {k.nama_peminatan}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-xs font-bold text-slate-600">
                        {k.terisi} / {k.kuota_maksimal}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      <ConfirmModal
        open={pendingDaftarKelas !== null}
        title={`Perbarui Kelas Jurusan ${jurusan}?`}
        description={`Saat ini terdapat ${placedCountForSelectedJurusan} siswa yang sudah ditempatkan di kelas jurusan ${jurusan}. Mengubah daftar kelas akan mengosongkan penempatan kelas jurusan ini sementara hingga Anda menjalankan ulang Penjurusan Global di Dashboard.`}
        confirmLabel="Ya, Perbarui Kuota"
        cancelLabel="Batal"
        variant="warning"
        loading={saving}
        onConfirm={() => {
          if (pendingDaftarKelas) {
            void executeSaveKuota(pendingDaftarKelas);
          }
        }}
        onCancel={() => setPendingDaftarKelas(null)}
      />
    </div>
  );
}
