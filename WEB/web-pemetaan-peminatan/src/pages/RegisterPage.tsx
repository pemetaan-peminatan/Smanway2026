import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  UserPlus,
  User,
  Lock,
  Hash,
  Loader2,
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const [nisn, setNisn] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tahunAktif, setTahunAktif] = useState<string | null>(null);

  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getTahunAjaranAktif()
      .then((res) => setTahunAktif(res.nama_tahun_ajaran))
      .catch(() => {});
  }, []);

  const isPasswordMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;
  const isPasswordMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nisnTrim = nisn.trim();
    const namaTrim = namaLengkap.trim();
    const passTrim = password.trim();
    const confirmTrim = confirmPassword.trim();

    if (!nisnTrim || !namaTrim || !passTrim || !confirmTrim) {
      showToast('Semua kolom wajib diisi!', 'error');
      return;
    }

    if (nisnTrim.length < 3) {
      showToast('NISN minimal harus terdiri dari 3 karakter.', 'error');
      return;
    }

    if (passTrim.length < 4) {
      showToast('Password minimal harus terdiri dari 4 karakter.', 'error');
      return;
    }

    if (passTrim !== confirmTrim) {
      showToast('Konfirmasi password tidak cocok. Periksa kembali.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await api.registerSiswa({
        nisn: nisnTrim,
        nama_lengkap: namaTrim,
        password: passTrim,
      });
      showToast(
        res.pesan || 'Registrasi berhasil! Silakan masuk dengan akun Anda.',
        'success'
      );
      navigate('/login', { replace: true, state: { nisn: nisnTrim } });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Registrasi gagal. Silakan coba lagi.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/95 p-2 shadow-xl shadow-slate-950/30 ring-4 ring-white/15">
            <img
              src="/logosman1wanayasa.png"
              alt="Logo SMAN 1 Wanayasa"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            Pendaftaran Akun Siswa
          </h1>
          <p className="mt-1 text-sm text-blue-200/90">
            SMAN 1 Wanayasa • Purwakarta
          </p>
          {tahunAktif && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-blue-100 ring-1 ring-white/15 backdrop-blur-xs">
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Pendaftaran Tahun Ajaran {tahunAktif}</span>
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white p-7 shadow-2xl shadow-slate-950/40 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-nisn"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                NISN
              </label>
              <div className="relative">
                <Hash className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-nisn"
                  type="text"
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="Contoh: 0091234567"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-4 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-nama"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-nama"
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Sesuai ijazah / akta kelahiran"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-4 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-11 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Catat atau ingat password Anda baik-baik untuk login kembali.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                Konfirmasi Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang password Anda"
                  disabled={loading}
                  className={`w-full rounded-xl border bg-slate-50/70 py-3 pr-4 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:ring-4 focus:outline-none disabled:opacity-60 ${
                    isPasswordMismatch
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                      : isPasswordMatch
                        ? 'border-emerald-300 focus:border-emerald-500 focus:ring-emerald-500/10'
                        : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/10'
                  }`}
                />
              </div>
              {isPasswordMismatch && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Password tidak cocok</span>
                </p>
              )}
              {isPasswordMatch && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Password cocok</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:bg-amber-600 active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mendaftarkan...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Daftar Akun</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 transition hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Sudah punya akun? Kembali ke Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
