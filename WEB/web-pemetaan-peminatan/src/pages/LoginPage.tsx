import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  LogIn,
  User,
  Lock,
  Loader2,
  CalendarRange,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface LoginLocationState {
  nisn?: string;
}

export function LoginPage() {
  const location = useLocation();
  const initialNisn =
    (location.state as LoginLocationState | null)?.nisn ?? '';

  const [nisn, setNisn] = useState(initialNisn);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tahunAktif, setTahunAktif] = useState<string | null>(null);

  const { saveSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getTahunAjaranAktif()
      .then((res) => setTahunAktif(res.nama_tahun_ajaran))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nisnTrim = nisn.trim();
    const passTrim = password.trim();

    if (!nisnTrim || !passTrim) {
      showToast('NISN dan Password harus diisi', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await api.loginUser({ nisn: nisnTrim, password: passTrim });
      const role = res.role === 'admin' ? 'admin' : 'siswa';
      const activeNisn = res.nisn || nisnTrim;
      const accessToken = res.access_token || activeNisn;

      saveSession(activeNisn, role, accessToken);
      showToast(`Halo ${role}! ${res.pesan || 'Login berhasil.'}`, 'success');
      navigate(role === 'admin' ? '/admin' : '/siswa', { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal login. Silakan coba lagi.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4 py-10 sm:px-6">
      {/* Subtle decorative glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative mx-auto w-full max-w-md">
        {/* School Branding */}
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/95 p-2.5 shadow-xl shadow-slate-950/30 ring-4 ring-white/15">
            <img
              src="/logosman1wanayasa.png"
              alt="Logo SMAN 1 Wanayasa"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            SMAN 1 WANAYASA
          </h1>
          <p className="mt-1 text-sm font-medium text-blue-200/90">
            Sistem Pemetaan Peminatan Siswa • Purwakarta
          </p>
          {tahunAktif && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-blue-100 ring-1 ring-white/15 backdrop-blur-xs">
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Tahun Ajaran Aktif: {tahunAktif}</span>
            </div>
          )}
        </div>

        {/* Login Card */}
        <div className="rounded-3xl bg-white p-7 shadow-2xl shadow-slate-950/40 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">Masuk ke Akun</h2>
            <p className="mt-1 text-sm text-slate-500">
              Gunakan NISN (Siswa) atau Username (Admin) Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="nisn"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                NISN / Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="nisn"
                  type="text"
                  autoComplete="username"
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="Masukkan NISN atau username"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pr-4 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Masuk</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-center">
            <p className="text-sm text-slate-600">
              Siswa baru belum punya akun?{' '}
              <Link
                to="/register"
                className="font-bold text-blue-600 transition hover:text-blue-700 hover:underline"
              >
                Daftar sekarang
              </Link>
            </p>
            <div className="flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-left text-xs text-slate-600">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <p className="leading-relaxed">
                <strong>Lupa password?</strong> Hubungi Admin Sekolah / Guru BK
                SMAN 1 Wanayasa dengan menyebutkan NISN untuk mereset kata sandi
                akun Anda.
              </p>
            </div>
          </div>
        </div>

        {/* Quick 3-Step Flow for Students */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-blue-100 backdrop-blur-xs">
          <p className="mb-2.5 text-[11px] font-bold tracking-wider text-blue-200 uppercase">
            Alur Singkat Pemetaan Siswa
          </p>
          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
            {[
              '1. Daftar & Masuk dengan NISN',
              '2. Isi Biodata, Nilai & Pilihan 1–2',
              '3. Pantau Hasil Kelas di Beranda',
            ].map((step) => (
              <div key={step} className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="leading-snug text-blue-100/90">{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
