import { useEffect, useState } from 'react';
import {
  X,
  User,
  Users,
  GraduationCap,
  Unlock,
  ShieldCheck,
  CalendarRange,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  Check,
  Trash2,
} from 'lucide-react';
import {
  formatJenisKelamin,
  getJurusanName,
  type ProfilSiswaResponse,
} from '../types/api';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';

interface StudentDetailModalProps {
  student: ProfilSiswaResponse | null;
  onClose: () => void;
  onUnlock?: (nisn: string) => Promise<void>;
  onDelete?: (nisn: string) => Promise<void>;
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
  onDelete,
}: StudentDetailModalProps) {
  const { session } = useAuth();
  const { showToast } = useToast();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  useEffect(() => {
    setResetPanelOpen(false);
    setNewPassword('');
    setShowNewPassword(false);
    setDeleteConfirmOpen(false);
  }, [student?.nisn]);

  useEffect(() => {
    if (
      !student ||
      confirmOpen ||
      deleteConfirmOpen ||
      unlocking ||
      deleting ||
      resettingPassword
    )
      return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    student,
    confirmOpen,
    deleteConfirmOpen,
    unlocking,
    deleting,
    resettingPassword,
    onClose,
  ]);

  if (!student) return null;

  const isAdmin = session?.role === 'admin';
  const canUnlock = Boolean(onUnlock) && student.is_tahun_aktif !== false;
  const canDelete = isAdmin && Boolean(onDelete);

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

  const handleConfirmDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete(student.nisn);
      setDeleteConfirmOpen(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  const handleResetPassword = async () => {
    const trimmed = newPassword.trim();
    if (trimmed.length < 4) {
      showToast('Password baru minimal harus 4 karakter.', 'error');
      return;
    }
    setResettingPassword(true);
    try {
      const res = await api.resetPasswordSiswa(student.nisn, trimmed);
      showToast(
        res.pesan || `Password akun ${student.nisn} berhasil direset.`,
        'success'
      );
      setResetPanelOpen(false);
      setNewPassword('');
      setShowNewPassword(false);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal mereset password akun siswa.';
      showToast(msg, 'error');
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        onClick={() => !unlocking && !deleting && !resettingPassword && onClose()}
      >
        <div
          className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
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
                {student.nis && (
                  <span className="rounded-lg bg-slate-200/70 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    NIS: {student.nis}
                  </span>
                )}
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
                  Data Akademik & Pemetaan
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
                  <p className="text-xs text-slate-500">Skor Akhir</p>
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
                <InfoRow label="NIS" value={student.nis} />
                <InfoRow
                  label="Jenis Kelamin"
                  value={formatJenisKelamin(student.jenis_kelamin)}
                />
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

          {/* Inline Reset Password Panel for Admin */}
          {isAdmin && resetPanelOpen && (
            <div className="border-t border-blue-100 bg-blue-50/70 px-6 py-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-900 uppercase">
                    <KeyRound className="h-4 w-4 text-blue-600" />
                    <span>Reset Password Siswa ({student.nisn})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewPassword(student.nisn)}
                    disabled={resettingPassword}
                    className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200 transition hover:bg-blue-100"
                  >
                    Gunakan NISN sebagai Password
                  </button>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Masukkan password baru (minimal 4 karakter)"
                      disabled={resettingPassword}
                      className="w-full rounded-xl border border-blue-200 bg-white py-2.5 pr-10 pl-3.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                      aria-label={
                        showNewPassword
                          ? 'Sembunyikan password'
                          : 'Lihat password'
                      }
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={resettingPassword || newPassword.trim().length < 4}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-50 sm:flex-none"
                    >
                      {resettingPassword ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                      <span>Simpan Password</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetPanelOpen(false);
                        setNewPassword('');
                      }}
                      disabled={resettingPassword}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {canUnlock && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 sm:text-sm"
                >
                  <Unlock className="h-4 w-4" />
                  <span>Buka Kunci Nilai</span>
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setResetPanelOpen((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 sm:text-sm"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Reset Password</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 sm:text-sm"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus Siswa</span>
                </button>
              )}
              {!canUnlock && student.is_tahun_aktif === false && (
                <span className="text-xs font-medium text-slate-400">
                  Nilai arsip bersifat hanya baca
                </span>
              )}
            </div>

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

      <ConfirmModal
        open={deleteConfirmOpen}
        title="Hapus Akun & Data Siswa Permanen?"
        description={`Akun login beserta seluruh biodata, nilai akademik, dan penempatan kelas milik ${student.nama_lengkap} (NISN: ${student.nisn}) akan dihapus secara permanen dan tidak dapat dikembalikan.`}
        confirmLabel="Ya, Hapus Permanen"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </>
  );
}
