import { useEffect } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Sliders,
  KeyRound,
  Unlock,
  FileSpreadsheet,
} from 'lucide-react';

interface HelpGuideModalProps {
  open: boolean;
  isAdmin: boolean;
  onClose: () => void;
}

export function HelpGuideModal({ open, isAdmin, onClose }: HelpGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/80 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {isAdmin
                  ? 'Panduan Penggunaan Portal Admin'
                  : 'Panduan Pemetaan Peminatan Siswa'}
              </h2>
              <p className="text-xs text-slate-500">
                SMAN 1 Wanayasa • Purwakarta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
            aria-label="Tutup panduan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm text-slate-700">
          {isAdmin ? (
            <>
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase">
                  Alur Kerja Tahunan Admin / BK
                </h3>
                <ol className="space-y-2.5">
                  {[
                    {
                      title: '1. Atur Kuota & Daftar Kelas',
                      desc: 'Buka menu Pengaturan Kuota, pilih masing-masing jurusan, lalu atur nama kelas dan daya tampung maksimalnya.',
                    },
                    {
                      title: '2. Pantau Pendaftaran Siswa',
                      desc: 'Pantau kartu Akun Siswa di Dashboard untuk melihat jumlah siswa yang sudah mendaftar dan yang sudah mengisi nilai.',
                    },
                    {
                      title: '3. Jalankan Penjurusan Global',
                      desc: 'Klik "Jalankan Penjurusan Global". Sistem menghitung skor akhir dari Nilai Rapor (50%), Literasi (25%), dan Numerasi (25%), lalu memfilter Tahap 1 (Pilihan 1) dan Tahap 2 (Pilihan 2).',
                    },
                    {
                      title: '4. Periksa Kelas, Siswa Tertolak & Unduh Excel',
                      desc: 'Tinjau hasil di menu Data Kelas & Siswa, lalu unduh laporan lengkap multi-sheet (.xlsx) di menu Tahun Ajaran & Laporan.',
                    },
                    {
                      title: '5. Buka Tahun Ajaran Baru (Tanpa Hapus Data Lama)',
                      desc: 'Untuk angkatan tahun depan, gunakan fitur "Buat Data Tahun Ajaran Baru". Seluruh data lama otomatis menjadi Arsip Histori yang tetap dapat diakses.',
                    },
                  ].map((step) => (
                    <li
                      key={step.title}
                      className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="font-bold text-slate-900">{step.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {step.desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Unlock className="h-4 w-4" />
                    <span>Buka Kunci Nilai</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
                    Jika siswa salah input nilai, cari nama siswa lalu klik{' '}
                    <strong>Buka Kunci Nilai</strong> di jendela detail biodata.
                  </p>
                </div>
                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                    <KeyRound className="h-4 w-4" />
                    <span>Reset Password & Hapus Siswa</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-blue-900/80">
                    Buka detail siswa (lewat pencarian atau <strong>Semua Akun</strong>)
                    untuk <strong>Reset Password</strong> atau <strong>Hapus Siswa</strong>{' '}
                    bila ada akun ganda/keliru.
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>Arsip, Excel & Reset TA</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-900/80">
                    Buka menu <strong>Tahun Ajaran & Laporan</strong> untuk
                    unduh Excel, membuat tahun ajaran baru, atau mereset data
                    tahun ajaran.
                  </p>
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold tracking-wider text-blue-700 uppercase">
                  3 Langkah Mudah Mengikuti Pemetaan Peminatan
                </h3>
                <ol className="space-y-2.5">
                  {[
                    {
                      title: '1. Lengkapi Data Pribadi & Orang Tua',
                      desc: 'Buka menu Data Pribadi, isi biodata lengkap (TTL, alamat, asal sekolah, dan data orang tua). Data pribadi tetap dapat diperbarui kapan saja selama tahun ajaran aktif.',
                    },
                    {
                      title: '2. Isi Nilai Akademik & Pilih Peminatan 1 & 2',
                      desc: 'Buka menu Nilai & Angket, masukkan rata-rata Nilai Rapor (0–100), skor Literasi (0–150), skor Numerasi (0–150), lalu pilih jurusan Pilihan 1 (utama) dan Pilihan 2 (alternatif).',
                    },
                    {
                      title: '3. Pantau Hasil Penempatan Kelas',
                      desc: 'Setelah panitia sekolah menjalankan pemetaan, hasil kelas penempatan Anda otomatis muncul pada halaman Beranda.',
                    },
                  ].map((step) => (
                    <li
                      key={step.title}
                      className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="font-bold text-slate-900">{step.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {step.desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900 uppercase">
                  <Sliders className="h-4 w-4" />
                  <span>Bagaimana Penjurusan Dihitung?</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-blue-950/85">
                  Skor pemetaan dihitung secara objektif dari{' '}
                  <strong>Nilai Rapor (50%)</strong>,{' '}
                  <strong>Skor Literasi (25%)</strong>, dan{' '}
                  <strong>Skor Numerasi (25%)</strong>. Sistem terlebih dahulu
                  menyeleksi berdasarkan <strong>Pilihan 1</strong>; jika kuota
                  Pilihan 1 penuh, Anda otomatis diseleksi ke sisa kuota{' '}
                  <strong>Pilihan 2</strong>.
                </p>
              </section>

              <section className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase">
                  <HelpCircle className="h-4 w-4" />
                  <span>Pertanyaan Umum</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-950/85">
                  <li>
                    • <strong>Salah input nilai setelah terkunci?</strong> Hubungi
                    Guru BK / Admin Sekolah dengan menyebutkan NISN agar kunci
                    input nilai Anda dibuka kembali.
                  </li>
                  <li>
                    • <strong>Lupa password?</strong> Hubungi Admin Sekolah untuk
                    mereset password akun NISN Anda.
                  </li>
                </ul>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Mengerti, Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
