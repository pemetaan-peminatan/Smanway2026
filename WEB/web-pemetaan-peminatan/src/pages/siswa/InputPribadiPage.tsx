import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  User,
  Users,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  Archive,
} from 'lucide-react';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatDateToIndonesian(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${day} ${BULAN_ID[monthIdx]} ${year}`;
}

function parseIndonesianDateToIso(dateStr: string): string {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const monthIdx = BULAN_ID.findIndex(
      (b) => b.toLowerCase() === parts[1].toLowerCase()
    );
    const year = parts[2];
    if (monthIdx >= 0 && /^\d{4}$/.test(year)) {
      const month = String(monthIdx + 1).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  }
  return '';
}

export function InputPribadiPage() {
  const { session } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loadingInit, setLoadingInit] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isArsip, setIsArsip] = useState(false);

  // Personal
  const [nis, setNis] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahirIso, setTanggalLahirIso] = useState('');
  const [tanggalLahirFallback, setTanggalLahirFallback] = useState('');
  const [alamatSiswa, setAlamatSiswa] = useState('');
  const [statusKeluarga, setStatusKeluarga] = useState('Kandung');
  const [anakKe, setAnakKe] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');

  // Parents
  const [namaAyah, setNamaAyah] = useState('');
  const [pekerjaanAyah, setPekerjaanAyah] = useState('');
  const [namaIbu, setNamaIbu] = useState('');
  const [pekerjaanIbu, setPekerjaanIbu] = useState('');
  const [alamatOrtu, setAlamatOrtu] = useState('');
  const [noTelpOrtu, setNoTelpOrtu] = useState('');
  const [alamatOrtuSama, setAlamatOrtuSama] = useState(false);

  // Guardian (Optional)
  const [namaWali, setNamaWali] = useState('');
  const [pekerjaanWali, setPekerjaanWali] = useState('');
  const [alamatWali, setAlamatWali] = useState('');
  const [noTelpWali, setNoTelpWali] = useState('');
  const [alamatWaliSama, setAlamatWaliSama] = useState(false);

  useEffect(() => {
    const loadOldData = async () => {
      if (!session?.nisn) return;
      setLoadingInit(true);
      try {
        const data = await api.getProfilSiswa(session.nisn);
        setIsArsip(data.is_tahun_aktif === false);
        setNis(data.nis || '');
        setJenisKelamin(data.jenis_kelamin || '');

        const ttl = data.tempat_tanggal_lahir || '';
        if (ttl.includes(', ')) {
          const [tempat, ...rest] = ttl.split(', ');
          const tglText = rest.join(', ');
          setTempatLahir(tempat);
          const iso = parseIndonesianDateToIso(tglText);
          if (iso) {
            setTanggalLahirIso(iso);
          } else {
            setTanggalLahirFallback(tglText);
          }
        } else {
          setTempatLahir(ttl);
        }

        const alamat = data.alamat_siswa || '';
        setAlamatSiswa(alamat);
        setStatusKeluarga(data.status_keluarga || 'Kandung');
        setAnakKe(data.anak_ke ? String(data.anak_ke) : '');
        setAsalSekolah(data.asal_sekolah || '');

        setNamaAyah(data.nama_ayah || '');
        setPekerjaanAyah(data.pekerjaan_ayah || '');
        setNamaIbu(data.nama_ibu || '');
        setPekerjaanIbu(data.pekerjaan_ibu || '');
        setAlamatOrtu(data.alamat_ortu || '');
        setNoTelpOrtu(data.no_telp_ortu || '');

        setNamaWali(data.nama_wali || '');
        setPekerjaanWali(data.pekerjaan_wali || '');
        setAlamatWali(data.alamat_wali || '');
        setNoTelpWali(data.no_telp_wali || '');

        if (alamat) {
          if (alamat === data.alamat_ortu) setAlamatOrtuSama(true);
          if (alamat === data.alamat_wali) setAlamatWaliSama(true);
        }
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat data sebelumnya';
        showToast(msg, 'error');
      } finally {
        setLoadingInit(false);
      }
    };

    loadOldData();
  }, [session?.nisn, showToast]);

  const handleAlamatSiswaChange = (val: string) => {
    setAlamatSiswa(val);
    if (alamatOrtuSama) setAlamatOrtu(val);
    if (alamatWaliSama) setAlamatWali(val);
  };

  const handleToggleAlamatOrtu = (checked: boolean) => {
    setAlamatOrtuSama(checked);
    if (checked) {
      setAlamatOrtu(alamatSiswa);
    } else {
      setAlamatOrtu('');
    }
  };

  const handleToggleAlamatWali = (checked: boolean) => {
    setAlamatWaliSama(checked);
    if (checked) {
      setAlamatWali(alamatSiswa);
    } else {
      setAlamatWali('');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!session?.nisn) return;

    const tempatTrim = tempatLahir.trim();
    const tglFormatted = tanggalLahirIso
      ? formatDateToIndonesian(tanggalLahirIso)
      : tanggalLahirFallback.trim();
    const gabunganTtl =
      tempatTrim && tglFormatted ? `${tempatTrim}, ${tglFormatted}` : tempatTrim;

    setSaving(true);
    try {
      const res = await api.updateProfilSiswa({
        nisn: session.nisn,
        nis: nis.trim() || null,
        jenis_kelamin: jenisKelamin || null,
        tempat_tanggal_lahir: gabunganTtl,
        alamat_siswa: alamatSiswa.trim(),
        status_keluarga: statusKeluarga,
        anak_ke: Number.parseInt(anakKe, 10) || 0,
        asal_sekolah: asalSekolah.trim(),
        nama_ayah: namaAyah.trim(),
        pekerjaan_ayah: pekerjaanAyah.trim(),
        nama_ibu: namaIbu.trim(),
        pekerjaan_ibu: pekerjaanIbu.trim(),
        alamat_ortu: alamatOrtu.trim(),
        no_telp_ortu: noTelpOrtu.trim(),
        nama_wali: namaWali.trim() || null,
        pekerjaan_wali: pekerjaanWali.trim() || null,
        no_telp_wali: noTelpWali.trim() || null,
        alamat_wali: alamatWali.trim() || null,
      });

      showToast(res.pesan || 'Data pribadi berhasil disimpan!', 'success');
      navigate('/siswa');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal menyimpan data pribadi.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            Data Pribadi & Keluarga
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Lengkapi informasi identitas diri, orang tua, dan wali (jika ada).
          </p>
        </div>
      </div>

      {loadingInit ? (
        <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white py-20">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {isArsip && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-amber-950">
              <Archive className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <p className="text-xs leading-relaxed font-medium">
                <strong>Mode Arsip (Hanya Baca):</strong> Periode tahun ajaran
                Anda telah selesai dan diarsipkan sehingga biodata tidak dapat
                diubah lagi.
              </p>
            </div>
          )}
          <fieldset disabled={isArsip || saving} className="space-y-6">
          {/* Section 1: Data Pribadi */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Biodata Siswa
                </h2>
                <p className="text-xs text-slate-500">
                  Informasi identitas pribadi peserta didik
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  NIS (Nomor Induk Siswa)
                </label>
                <input
                  type="text"
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  placeholder="Contoh: 262710001"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Jenis Kelamin (L / P)
                </label>
                <select
                  value={jenisKelamin}
                  onChange={(e) => setJenisKelamin(e.target.value)}
                  className={inputClass}
                >
                  <option value="">-- Pilih Jenis Kelamin --</option>
                  <option value="L">L — Laki-laki</option>
                  <option value="P">P — Perempuan</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Tempat Lahir
                </label>
                <input
                  type="text"
                  value={tempatLahir}
                  onChange={(e) => setTempatLahir(e.target.value)}
                  placeholder="Contoh: Purwakarta"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  value={tanggalLahirIso}
                  onChange={(e) => {
                    setTanggalLahirIso(e.target.value);
                    setTanggalLahirFallback('');
                  }}
                  className={inputClass}
                />
                {(tanggalLahirIso || tanggalLahirFallback) && (
                  <p className="mt-1 text-xs text-slate-500">
                    Tersimpan sebagai:{' '}
                    <span className="font-semibold text-slate-700">
                      {tanggalLahirIso
                        ? formatDateToIndonesian(tanggalLahirIso)
                        : tanggalLahirFallback}
                    </span>
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Alamat Lengkap Siswa
                </label>
                <textarea
                  rows={2}
                  value={alamatSiswa}
                  onChange={(e) => handleAlamatSiswaChange(e.target.value)}
                  placeholder="Kp. / Jl., RT/RW, Desa, Kecamatan, Kabupaten"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Status dalam Keluarga
                </label>
                <select
                  value={statusKeluarga}
                  onChange={(e) => setStatusKeluarga(e.target.value)}
                  className={inputClass}
                >
                  <option value="Kandung">Anak Kandung</option>
                  <option value="Tiri">Anak Tiri</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Anak Ke-
                </label>
                <input
                  type="number"
                  min={1}
                  value={anakKe}
                  onChange={(e) => setAnakKe(e.target.value)}
                  placeholder="Contoh: 1"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Asal Sekolah (SMP / MTs)
                </label>
                <input
                  type="text"
                  value={asalSekolah}
                  onChange={(e) => setAsalSekolah(e.target.value)}
                  placeholder="Contoh: SMPN 1 Wanayasa"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Section 2: Data Orang Tua */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Data Orang Tua
                </h2>
                <p className="text-xs text-slate-500">
                  Informasi ayah, ibu, alamat, dan nomor kontak aktif
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Nama Ayah
                </label>
                <input
                  type="text"
                  value={namaAyah}
                  onChange={(e) => setNamaAyah(e.target.value)}
                  placeholder="Nama lengkap ayah"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Pekerjaan Ayah
                </label>
                <input
                  type="text"
                  value={pekerjaanAyah}
                  onChange={(e) => setPekerjaanAyah(e.target.value)}
                  placeholder="Contoh: Wiraswasta / PNS / Petani"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Nama Ibu
                </label>
                <input
                  type="text"
                  value={namaIbu}
                  onChange={(e) => setNamaIbu(e.target.value)}
                  placeholder="Nama lengkap ibu"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Pekerjaan Ibu
                </label>
                <input
                  type="text"
                  value={pekerjaanIbu}
                  onChange={(e) => setPekerjaanIbu(e.target.value)}
                  placeholder="Contoh: Ibu Rumah Tangga / Guru"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Alamat Orang Tua
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-blue-700">
                    <input
                      type="checkbox"
                      checked={alamatOrtuSama}
                      onChange={(e) => handleToggleAlamatOrtu(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Sama dengan alamat siswa</span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={alamatOrtu}
                  onChange={(e) => setAlamatOrtu(e.target.value)}
                  disabled={alamatOrtuSama}
                  placeholder="Alamat tempat tinggal orang tua"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  No. Telepon / WhatsApp Orang Tua
                </label>
                <input
                  type="tel"
                  value={noTelpOrtu}
                  onChange={(e) => setNoTelpOrtu(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Section 3: Data Wali (Opsional) */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Data Wali <span className="font-normal text-slate-400">(Opsional)</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Kosongkan bagian ini jika siswa tinggal bersama orang tua kandung
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Nama Wali
                </label>
                <input
                  type="text"
                  value={namaWali}
                  onChange={(e) => setNamaWali(e.target.value)}
                  placeholder="Opsional"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Pekerjaan Wali
                </label>
                <input
                  type="text"
                  value={pekerjaanWali}
                  onChange={(e) => setPekerjaanWali(e.target.value)}
                  placeholder="Opsional"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Alamat Wali
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-blue-700">
                    <input
                      type="checkbox"
                      checked={alamatWaliSama}
                      onChange={(e) => handleToggleAlamatWali(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Sama dengan alamat siswa</span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={alamatWali}
                  onChange={(e) => setAlamatWali(e.target.value)}
                  disabled={alamatWaliSama}
                  placeholder="Opsional"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  No. Telepon / WhatsApp Wali
                </label>
                <input
                  type="tel"
                  value={noTelpWali}
                  onChange={(e) => setNoTelpWali(e.target.value)}
                  placeholder="Opsional"
                  className={inputClass}
                />
              </div>
            </div>
          </section>
          </fieldset>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/siswa')}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              {isArsip ? 'Kembali' : 'Batal'}
            </button>
            {!isArsip && (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Simpan Data Pribadi</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
