import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCheck,
  GraduationCap,
  UserCircle,
  Sliders,
  School,
  LogOut,
  CalendarRange,
  Archive,
  RotateCcw,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTahunAjaran } from '../context/TahunAjaranContext';
import { useToast } from '../context/ToastContext';
import { HelpGuideModal } from './HelpGuideModal';
import { ConfirmModal } from './ConfirmModal';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const SISWA_NAV: NavItem[] = [
  { to: '/siswa', label: 'Beranda', shortLabel: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/siswa/data-pribadi', label: 'Data Pribadi', shortLabel: 'Biodata', icon: UserCheck },
  { to: '/siswa/data-akademik', label: 'Nilai & Angket', shortLabel: 'Akademik', icon: GraduationCap },
  { to: '/siswa/profil', label: 'Profil Saya', shortLabel: 'Profil', icon: UserCircle },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard SPK', shortLabel: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/admin/kuota', label: 'Pengaturan Kuota', shortLabel: 'Kuota', icon: Sliders },
  { to: '/admin/kelas', label: 'Data Kelas & Siswa', shortLabel: 'Kelas', icon: School },
  { to: '/admin/profil', label: 'Tahun Ajaran & Laporan', shortLabel: 'Arsip', icon: CalendarRange },
];

export function AppLayout() {
  const { session, logout } = useAuth();
  const {
    tahunList,
    selectedTahun,
    selectedTahunId,
    isViewingArchive,
    setSelectedTahunId,
    selectActiveTahun,
  } = useTahunAjaran();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [helpOpen, setHelpOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const isAdmin = session?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : SISWA_NAV;

  const handleLogout = () => {
    setLogoutConfirmOpen(false);
    logout();
    showToast(isAdmin ? 'Admin berhasil logout' : 'Berhasil logout', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r border-slate-200/80 bg-white lg:flex">
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <img
            src="/logosman1wanayasa.png"
            alt="Logo SMAN 1 Wanayasa"
            className="h-11 w-11 rounded-xl bg-slate-50 object-contain p-1 ring-1 ring-slate-200/70"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-slate-900">
              SMAN 1 WANAYASA
            </p>
            <p className="truncate text-xs font-medium text-slate-500">
              {isAdmin ? 'Portal Admin SPK' : 'Portal Peminatan Siswa'}
            </p>
          </div>
        </div>

        {/* Admin Academic Year Switcher */}
        {isAdmin && tahunList.length > 0 && (
          <div className="border-b border-slate-100 px-4 py-3.5">
            <label
              htmlFor="sidebar-year-select"
              className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase"
            >
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Tahun Ajaran</span>
            </label>
            <select
              id="sidebar-year-select"
              value={selectedTahunId ?? ''}
              onChange={(e) => setSelectedTahunId(Number(e.target.value))}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-bold transition focus:outline-none ${
                isViewingArchive
                  ? 'border-amber-300 bg-amber-50 text-amber-900 focus:border-amber-500'
                  : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-blue-500 focus:bg-white'
              }`}
            >
              {tahunList.map((ta) => (
                <option key={ta.id_tahun_ajaran} value={ta.id_tahun_ajaran}>
                  {ta.nama_tahun_ajaran} {ta.is_active ? '(Aktif)' : '(Arsip)'}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 px-4 py-5">
          <p className="px-3 pb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Menu Utama
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer Account Card */}
        <div className="space-y-2 border-t border-slate-100 p-4">
          <div className="rounded-2xl bg-slate-50 px-3.5 py-3">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {isAdmin ? 'Administrator' : 'Akun Siswa'}
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-slate-800">
              {session?.nisn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Panduan Penggunaan</span>
          </button>
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/logosman1wanayasa.png"
              alt="Logo SMAN 1 Wanayasa"
              className="h-9 w-9 rounded-lg object-contain"
            />
            <div>
              <p className="text-sm font-extrabold leading-tight text-slate-900">
                SMAN 1 Wanayasa
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {isAdmin ? 'Admin SPK' : `NISN: ${session?.nisn}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && tahunList.length > 0 && (
              <select
                aria-label="Pilih Tahun Ajaran"
                value={selectedTahunId ?? ''}
                onChange={(e) => setSelectedTahunId(Number(e.target.value))}
                className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${
                  isViewingArchive
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {tahunList.map((ta) => (
                  <option key={ta.id_tahun_ajaran} value={ta.id_tahun_ajaran}>
                    {ta.nama_tahun_ajaran} {ta.is_active ? '★' : '(Arsip)'}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Panduan penggunaan"
              className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Panduan</span>
            </button>
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-24 lg:pb-10 lg:pl-68">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Archive Banner when Admin views a past Academic Year */}
          {isAdmin && isViewingArchive && selectedTahun && (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-300/90 bg-amber-50 px-5 py-3.5 text-amber-950 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Archive className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="text-sm font-extrabold">
                    Mode Arsip Histori — Tahun Ajaran {selectedTahun.nama_tahun_ajaran}
                  </p>
                  <p className="text-xs text-amber-900/80">
                    Anda sedang meninjau data histori (hanya baca). Data dapat dilihat
                    dan diekspor ke Excel tanpa memengaruhi tahun ajaran aktif.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={selectActiveTahun}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Kembali ke Tahun Aktif</span>
              </button>
            </div>
          )}

          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/90 bg-white/95 px-2 py-1.5 backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <HelpGuideModal
        open={helpOpen}
        isAdmin={isAdmin}
        onClose={() => setHelpOpen(false)}
      />

      <ConfirmModal
        open={logoutConfirmOpen}
        title="Keluar dari Aplikasi?"
        description="Pastikan seluruh perubahan data Anda sudah tersimpan sebelum keluar dari sesi akun ini."
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        variant="danger"
        onConfirm={handleLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}
