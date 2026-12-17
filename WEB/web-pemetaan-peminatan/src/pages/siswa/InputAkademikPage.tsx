import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Save,
  Lock,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getJurusanName,
  JURUSAN_OPTIONS,
  type ProfilSiswaResponse,
} from '../../types/api';
import { ConfirmModal } from '../../components/ConfirmModal';

interface PendingSubmission {
  nilai_raport: number;
  nilai_literasi: number;
  nilai_numerasi: number;
  id_angket_pilihan: number;
  id_angket_pilihan_2: number;
}

export function InputAkademikPage() {
  const { session } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loadingInit, setLoadingInit] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profil, setProfil] = useState<ProfilSiswaResponse | null>(null);
  const [pendingSubmit, setPendingSubmit] = useState<PendingSubmission | null>(
    null
  );

  const [nilaiRaport, setNilaiRaport] = useState('');
  const [nilaiLiterasi, setNilaiLiterasi] = useState('');
  const [nilaiNumerasi, setNilaiNumerasi] = useState('');
  const [idAngket1, setIdAngket1] = useState('');
  const [idAngket2, setIdAngket2] = useState('');

  useEffect(() => {
    const loadOldData = async () => {
      if (!session?.nisn) return;
      setLoadingInit(true);
      try {
        const data = await api.getProfilSiswa(session.nisn);
        setProfil(data);
        if (data.nilai_raport != null) setNilaiRaport(String(data.nilai_raport));
        if (data.nilai_literasi != null)
          setNilaiLiterasi(String(data.nilai_literasi));
        if (data.nilai_numerasi != null)
          setNilaiNumerasi(String(data.nilai_numerasi));
        if (data.id_angket_pilihan != null)
          setIdAngket1(String(data.id_angket_pilihan));
        if (data.id_angket_pilihan_2 != null)
          setIdAngket2(String(data.id_angket_pilihan_2));
      } catch {
        // Ignore initial load errors, user can still submit
      } finally {
        setLoadingInit(false);
      }
    };
    loadOldData();
  }, [session?.nisn]);

  const isLocked =
    (profil?.nilai_raport !== null &&
      profil?.nilai_raport !== undefined &&
      profil.nilai_raport > 0) ||
    profil?.is_tahun_aktif === false;

  const handleSelectPilihan1 = (idStr: string) => {
    setIdAngket1(idStr);
    if (idAngket2 === idStr) {
      setIdAngket2('');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!session?.nisn) return;

    const valRaport = Number.parseFloat(nilaiRaport);
    const valLiterasi = Number.parseFloat(nilaiLiterasi);
    const valNumerasi = Number.parseFloat(nilaiNumerasi);
    const valAngket1 = Number.parseInt(idAngket1, 10);
    const valAngket2 = Number.parseInt(idAngket2, 10);

    if (Number.isNaN(valRaport) || valRaport < 0 || valRaport > 100) {
      showToast('Nilai rata-rata raport harus dalam rentang 0 - 100', 'error');
      return;
    }
    if (Number.isNaN(valLiterasi) || valLiterasi < 0 || valLiterasi > 150) {
      showToast('Skor psikotes literasi harus dalam rentang 0 - 150', 'error');
      return;
    }
    if (Number.isNaN(valNumerasi) || valNumerasi < 0 || valNumerasi > 150) {
      showToast('Skor psikotes numerasi harus dalam rentang 0 - 150', 'error');
      return;
    }
    if (Number.isNaN(valAngket1) || valAngket1 <= 0) {
      showToast('Silakan pilih Peminatan Pilihan 1 (Utama) terlebih dahulu', 'error');
      return;
    }
    if (Number.isNaN(valAngket2) || valAngket2 <= 0) {
      showToast('Silakan pilih Peminatan Pilihan 2 (Alternatif) terlebih dahulu', 'error');
      return;
    }
    if (valAngket1 === valAngket2) {
      showToast('Pilihan 2 tidak boleh sama dengan Pilihan 1', 'error');
      return;
    }

    setPendingSubmit({
      nilai_raport: valRaport,
      nilai_literasi: valLiterasi,
      nilai_numerasi: valNumerasi,
      id_angket_pilihan: valAngket1,
      id_angket_pilihan_2: valAngket2,
    });
  };

  const handleConfirmSave = async () => {
    if (!session?.nisn || !pendingSubmit) return;

    setSaving(true);
    try {
      const res = await api.updateNilaiSiswa({
        nisn: session.nisn,
        ...pendingSubmit,
      });
      setPendingSubmit(null);
      showToast(res.pesan || 'Data akademik berhasil disimpan!', 'success');
      navigate('/siswa');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal menyimpan data akademik.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/siswa')}
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Beranda</span>
        </button>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Data Akademik & Peminatan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Masukkan nilai raport (0 - 100), skor psikotes literasi & numerasi (0 - 150),
          serta tentukan Peminatan Pilihan 1 & Pilihan 2.
        </p>
      </div>

      {loadingInit ? (
        <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white py-20">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : isLocked ? (
        <div className="rounded-3xl border border-amber-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Data Akademik Sudah Terkunci
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Anda sudah mengirimkan data nilai dan pilihan peminatan. Jika ada
                kesalahan input, silakan hubungi Admin Sekolah untuk membuka kunci
                nilai Anda.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Nilai Raport</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">
                {profil?.nilai_raport ?? '-'}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Literasi</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">
                {profil?.nilai_literasi ?? '-'}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Numerasi</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">
                {profil?.nilai_numerasi ?? '-'}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-4 sm:col-span-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-amber-700">
                    Pilihan Peminatan 1 (Utama)
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-amber-950">
                    {getJurusanName(profil?.id_angket_pilihan)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-blue-700">
                    Pilihan Peminatan 2 (Alternatif)
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-blue-950">
                    {getJurusanName(profil?.id_angket_pilihan_2)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-xs leading-relaxed font-medium">
              <strong>Perhatian:</strong> Setelah disimpan, data akademik dan
              pilihan jurusan akan <strong>otomatis terkunci</strong> untuk menjaga
              validitas perhitungan pemetaan. Pastikan semua angka dan pilihan sudah
              benar sebelum menyimpan.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-blue-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <p className="text-xs leading-relaxed">
              Skor akhir dihitung dari <strong>Nilai Rapor (50%)</strong>,{' '}
              <strong>Literasi (25%)</strong>, dan{' '}
              <strong>Numerasi (25%)</strong>. Peminatan Pilihan 1 & 2 berfungsi
              sebagai filter penjurusan sesuai ketersediaan kuota.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="raport"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                Rata-rata Nilai Raport (0 - 100) — Bobot 50%
              </label>
              <input
                id="raport"
                type="number"
                step="0.01"
                min={0}
                max={100}
                required
                value={nilaiRaport}
                onChange={(e) => setNilaiRaport(e.target.value)}
                placeholder="Contoh: 85.5"
                disabled={saving}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="literasi"
                  className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
                >
                  Skor Literasi (0 - 150) — Bobot 25%
                </label>
                <input
                  id="literasi"
                  type="number"
                  step="0.01"
                  min={0}
                  max={150}
                  required
                  value={nilaiLiterasi}
                  onChange={(e) => setNilaiLiterasi(e.target.value)}
                  placeholder="Contoh: 112"
                  disabled={saving}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="numerasi"
                  className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
                >
                  Skor Numerasi (0 - 150) — Bobot 25%
                </label>
                <input
                  id="numerasi"
                  type="number"
                  step="0.01"
                  min={0}
                  max={150}
                  required
                  value={nilaiNumerasi}
                  onChange={(e) => setNilaiNumerasi(e.target.value)}
                  placeholder="Contoh: 108"
                  disabled={saving}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Pilihan 1 */}
          <div>
            <div className="mb-1 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                Peminatan Pilihan 1 (Prioritas Utama)
              </h2>
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Jurusan pertama yang diprioritaskan saat seleksi penjurusan.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {JURUSAN_OPTIONS.map((j) => {
                const idStr = String(j.id);
                const selected = idAngket1 === idStr;
                return (
                  <button
                    key={j.id}
                    type="button"
                    disabled={saving}
                    onClick={() => handleSelectPilihan1(idStr)}
                    className={`rounded-2xl border px-4 py-3.5 text-sm font-bold transition ${
                      selected
                        ? 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-500/25'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    {j.nama}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pilihan 2 */}
          <div>
            <div className="mb-1 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                Peminatan Pilihan 2 (Alternatif)
              </h2>
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Jurusan cadangan jika kuota pada Pilihan 1 sudah penuh (harus berbeda
              dari Pilihan 1).
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {JURUSAN_OPTIONS.map((j) => {
                const idStr = String(j.id);
                const isSameAsFirst = idAngket1 === idStr;
                const selected = idAngket2 === idStr;
                return (
                  <button
                    key={j.id}
                    type="button"
                    disabled={saving || isSameAsFirst}
                    onClick={() => setIdAngket2(idStr)}
                    className={`rounded-2xl border px-4 py-3.5 text-sm font-bold transition ${
                      isSameAsFirst
                        ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through'
                        : selected
                          ? 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-500/25'
                          : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    {j.nama}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/siswa')}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:bg-amber-600 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Simpan Data Akademik</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <ConfirmModal
        open={pendingSubmit !== null}
        title="Konfirmasi & Kunci Data Akademik?"
        description="Periksa kembali seluruh angka dan pilihan jurusan Anda di bawah ini. Setelah disimpan, data akan otomatis terkunci dan hanya dapat dibuka kembali oleh Admin Sekolah."
        confirmLabel="Ya, Simpan & Kunci"
        cancelLabel="Periksa Lagi"
        variant="warning"
        loading={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setPendingSubmit(null)}
      >
        {pendingSubmit && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white p-2.5 shadow-xs">
                <p className="text-[11px] text-slate-500">Raport</p>
                <p className="mt-0.5 text-base font-extrabold text-slate-900">
                  {pendingSubmit.nilai_raport}
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-xs">
                <p className="text-[11px] text-slate-500">Literasi</p>
                <p className="mt-0.5 text-base font-extrabold text-slate-900">
                  {pendingSubmit.nilai_literasi}
                </p>
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-xs">
                <p className="text-[11px] text-slate-500">Numerasi</p>
                <p className="mt-0.5 text-base font-extrabold text-slate-900">
                  {pendingSubmit.nilai_numerasi}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2 font-bold text-amber-900">
              <span>Pilihan 1 (Utama)</span>
              <span>{getJurusanName(pendingSubmit.id_angket_pilihan)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 font-bold text-blue-900">
              <span>Pilihan 2 (Alternatif)</span>
              <span>{getJurusanName(pendingSubmit.id_angket_pilihan_2)}</span>
            </div>
          </div>
        )}
      </ConfirmModal>
    </div>
  );
}
