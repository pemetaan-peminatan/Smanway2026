import { useState } from 'react';
import {
  X,
  User,
  Users,
  GraduationCap,
  Unlock,
  ShieldCheck,
  CalendarRange,
} from 'lucide-react';
import { getJurusanName, type ProfilSiswaResponse } from '../types/api';
import { StatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';

interface StudentDetailModalProps {
  student: ProfilSiswaResponse | null;
  onClose: () => void;
  onUnlock?: (nisn: string) => Promise<void>;
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  const display =
    value === null || value === undefined || value === '' ? '-' : String(value);
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-800 sm:text-right">
        {display}
      </span>
    </div>
  );
}

export function StudentDetailModal({
  student,
  onClose,
  onUnlock,
}: StudentDetailModalProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  if (!student) return null;

  const canUnlock = Boolean(onUnlock) && student.is_tahun_aktif !== false;

  const handleConfirmUnlock = async () => {
    if (!onUnlock) return;
    setUnlocking(true);
    try {
      await onUnlock(student.nisn);
      setConfirmOpen(false);
      onClose();
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {student.nama_lengkap}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-slate-200/70 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  NISN: {student.nisn}
                </span>
                {student.nama_tahun_ajaran && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/80">
                    <CalendarRange className="h-3 w-3" />
                    TA {student.nama_tahun_ajaran}
                    {student.is_tahun_aktif === false ? ' (Arsip)' : ''}
                  </span>
                )}
                <StatusBadge status={student.status_validasi_nilai} size="sm" />
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
              aria-label="Tutup modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Academic Summary */}
            <section className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
              <div className="mb-3 flex items-center gap-2 text-blue-800">
                <GraduationCap className="h-4 w-4" />
                <h3 className="text-xs font-bold tracking-wider uppercase">
                  Data Akademik & SPK
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-white p-3 shadow-xs">
                  <p className="text-xs text-slate-500">Raport</p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900">
                    {student.nilai_raport ?? '-'}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-xs">
                  <p className="text-xs text-slate-500">Literasi</p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900">
                    {student.nilai_literasi ?? '-'}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-xs">
                  <p className="text-xs text-slate-500">Numerasi</p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900">
                    {student.nilai_numerasi ?? '-'}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-xs">
                  <p className="text-xs text-slate-500">Skor SPK</p>
                  <p className="mt-0.5 text-lg font-bold text-blue-700">
                    {student.skor_spk != null
                      ? student.skor_spk.toFixed(4)
                      : '0.0000'}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl bg-white/80 px-3.5 py-2 text-sm">
                  <span className="text-slate-500">Pilihan 1 (Utama)</span>
                  <span className="font-bold text-amber-800">
                    {getJurusanName(student.id_angket_pilihan)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/80 px-3.5 py-2 text-sm">
                  <span className="text-slate-500">Pilihan 2 (Alternatif)</span>
                  <span className="font-bold text-blue-800">
                    {getJurusanName(student.id_angket_pilihan_2)}
                  </span>
                </div>
              </div>
            </section>

            {/* Personal */}
            <section className="rounded-2xl border border-slate-200/80 p-4">
              <div className="mb-3 flex items-center gap-2 text-slate-700">
                <User className="h-4 w-4" />
                <h3 className="text-xs font-bold tracking-wider uppercase">
                  Biodata Pribadi
                </h3>
              </div>
              <div className="space-y-2.5">
                <InfoRow
                  label="Tempat, Tanggal Lahir"
                  value={student.tempat_tanggal_lahir}
                />
                <InfoRow label="Alamat Siswa" value={student.alamat_siswa} />
                <InfoRow
                  label="Status Keluarga"
                  value={
                    student.status_keluarga
                      ? `${student.status_keluarga} (Anak ke-${student.anak_ke ?? 0})`
                      : '-'
                  }
                />
                <InfoRow label="Asal Sekolah" value={student.asal_sekolah} />
              </div>
            </section>

            {/* Parents */}
            <section className="rounded-2xl border border-slate-200/80 p-4">
              <div className="mb-3 flex items-center gap-2 text-slate-700">
                <Users className="h-4 w-4" />
                <h3 className="text-xs font-bold tracking-wider uppercase">
                  Data Orang Tua
                </h3>
              </div>
              <div className="space-y-2.5">
                <InfoRow
                  label="Ayah"
                  value={
                    student.nama_ayah
                      ? `${student.nama_ayah} (${student.pekerjaan_ayah || '-'})`
                      : '-'
                  }
                />
                <InfoRow
                  label="Ibu"
                  value={
                    student.nama_ibu
                      ? `${student.nama_ibu} (${student.pekerjaan_ibu || '-'})`
                      : '-'
                  }
                />
                <InfoRow label="Alamat Orang Tua" value={student.alamat_ortu} />
                <InfoRow label="No. Telp/HP Ortu" value={student.no_telp_ortu} />
              </div>
            </section>

            {/* Guardian */}
            {(student.nama_wali ||
              student.pekerjaan_wali ||
              student.no_telp_wali ||
              student.alamat_wali) && (
              <section className="rounded-2xl border border-slate-200/80 p-4">
                <div className="mb-3 flex items-center gap-2 text-slate-700">
                  <ShieldCheck className="h-4 w-4" />
                  <h3 className="text-xs font-bold tracking-wider uppercase">
                    Data Wali
                  </h3>
                </div>
                <div className="space-y-2.5">
                  <InfoRow label="Nama Wali" value={student.nama_wali} />
                  <InfoRow
                    label="Pekerjaan Wali"
                    value={student.pekerjaan_wali}
                  />
                  <InfoRow label="Alamat Wali" value={student.alamat_wali} />
                  <InfoRow
                    label="No. Telp/HP Wali"
                    value={student.no_telp_wali}
                  />
                </div>
              </section>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            {canUnlock ? (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
              >
                <Unlock className="h-4 w-4" />
                <span>Buka Kunci Nilai</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-slate-400">
                {student.is_tahun_aktif === false
                  ? 'Data arsip bersifat hanya baca'
                  : ''}
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Buka Kunci Nilai Siswa?"
        description={`Data nilai akademik milik ${student.nama_lengkap} (${student.nisn}) akan di-reset sehingga siswa dapat melakukan input ulang.`}
        confirmLabel="Ya, Buka Kunci"
        variant="warning"
        loading={unlocking}
        onConfirm={handleConfirmUnlock}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
