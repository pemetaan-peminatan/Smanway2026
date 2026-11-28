import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import type { UserRole } from './types/api';
import { AppLayout } from './components/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SiswaDashboardPage } from './pages/siswa/SiswaDashboardPage';
import { InputPribadiPage } from './pages/siswa/InputPribadiPage';
import { InputAkademikPage } from './pages/siswa/InputAkademikPage';
import { SiswaProfilePage } from './pages/siswa/SiswaProfilePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminKuotaPage } from './pages/admin/AdminKuotaPage';
import { AdminKelasPage } from './pages/admin/AdminKelasPage';
import { AdminDetailKelasPage } from './pages/admin/AdminDetailKelasPage';
import { AdminProfilePage } from './pages/admin/AdminProfilePage';
import type { ReactNode } from 'react';

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (session) {
    return (
      <Navigate
        to={session.role === 'admin' ? '/admin' : '/siswa'}
        replace
      />
    );
  }
  return <>{children}</>;
}

function RequireRole({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  const { session } = useAuth();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (session.role !== role) {
    return (
      <Navigate
        to={session.role === 'admin' ? '/admin' : '/siswa'}
        replace
      />
    );
  }
  return <>{children}</>;
}

function RootRedirect() {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={session.role === 'admin' ? '/admin' : '/siswa'}
      replace
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      {/* Siswa Portal Routes */}
      <Route
        path="/siswa"
        element={
          <RequireRole role="siswa">
            <AppLayout />
          </RequireRole>
        }
      >
        <Route index element={<SiswaDashboardPage />} />
        <Route path="data-pribadi" element={<InputPribadiPage />} />
        <Route path="data-akademik" element={<InputAkademikPage />} />
        <Route path="profil" element={<SiswaProfilePage />} />
      </Route>

      {/* Admin Portal Routes */}
      <Route
        path="/admin"
        element={
          <RequireRole role="admin">
            <AppLayout />
          </RequireRole>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="kuota" element={<AdminKuotaPage />} />
        <Route path="kelas" element={<AdminKelasPage />} />
        <Route path="kelas/ditolak" element={<AdminDetailKelasPage />} />
        <Route path="kelas/:idKelas" element={<AdminDetailKelasPage />} />
        <Route path="profil" element={<AdminProfilePage />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
