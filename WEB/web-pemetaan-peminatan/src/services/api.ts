import type {
  BuatTahunAjaranRequest,
  DefaultResponse,
  DetailKelasResponse,
  EksekusiResponse,
  KelasResponse,
  LoginRequest,
  LoginResponse,
  ProfilSiswaResponse,
  RegisterRequest,
  RegisterResponse,
  ResetTahunAjaranRequest,
  ResetTahunAjaranResponse,
  SetupPeminatanRequest,
  TahunAjaranActionResponse,
  TahunAjaranAktif,
  TahunAjaranSummary,
  UpdateNilaiRequest,
  UpdateProfilRequest,
} from '../types/api';

const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 120_000;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const token = localStorage.getItem('pp_token');
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!res.ok) {
      if (res.status === 401 && path !== '/login/' && token) {
        window.dispatchEvent(new CustomEvent('pp:unauthorized'));
      }
      let msg = `Permintaan gagal (HTTP ${res.status})`;
      if (data && typeof data === 'object') {
        const obj = data as Record<string, unknown>;
        if (typeof obj.detail === 'string') {
          msg = obj.detail;
        } else if (Array.isArray(obj.detail) && obj.detail.length > 0) {
          const first = obj.detail[0] as Record<string, unknown>;
          msg = typeof first?.msg === 'string' ? first.msg : msg;
        } else if (typeof obj.pesan === 'string') {
          msg = obj.pesan;
        }
      }
      throw new ApiError(msg, res.status);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Waktu koneksi habis. Silakan coba lagi.', 408);
    }
    throw new ApiError(
      'Gagal terhubung ke server. Periksa koneksi internet Anda.',
      0
    );
  } finally {
    window.clearTimeout(timer);
  }
}

function buildYearQuery(tahunAjaranId?: number | null): string {
  return tahunAjaranId ? `?tahun_ajaran_id=${tahunAjaranId}` : '';
}

export const api = {
  // Tahun Ajaran & Histori
  getTahunAjaranAktif(): Promise<TahunAjaranAktif> {
    return request<TahunAjaranAktif>('/tahun-ajaran/aktif');
  },

  getDaftarTahunAjaran(): Promise<TahunAjaranSummary[]> {
    return request<TahunAjaranSummary[]>('/tahun-ajaran/');
  },

  buatTahunAjaranBaru(
    payload: BuatTahunAjaranRequest
  ): Promise<TahunAjaranActionResponse> {
    return request<TahunAjaranActionResponse>('/tahun-ajaran/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  aktifkanTahunAjaran(
    idTahunAjaran: number
  ): Promise<TahunAjaranActionResponse> {
    return request<TahunAjaranActionResponse>(
      `/tahun-ajaran/${idTahunAjaran}/aktifkan`,
      {
        method: 'PUT',
      }
    );
  },

  resetTahunAjaran(
    idTahunAjaran: number,
    payload: ResetTahunAjaranRequest
  ): Promise<ResetTahunAjaranResponse> {
    return request<ResetTahunAjaranResponse>(
      `/tahun-ajaran/${idTahunAjaran}/reset`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  hapusTahunAjaran(idTahunAjaran: number): Promise<DefaultResponse> {
    return request<DefaultResponse>(`/tahun-ajaran/${idTahunAjaran}`, {
      method: 'DELETE',
    });
  },

  // Auth
  registerSiswa(payload: RegisterRequest): Promise<RegisterResponse> {
    return request<RegisterResponse>('/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginUser(payload: LoginRequest): Promise<LoginResponse> {
    return request<LoginResponse>('/login/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Siswa
  getProfilSiswa(nisn: string): Promise<ProfilSiswaResponse> {
    return request<ProfilSiswaResponse>(
      `/profil-siswa/${encodeURIComponent(nisn)}`
    );
  },

  updateProfilSiswa(payload: UpdateProfilRequest): Promise<DefaultResponse> {
    return request<DefaultResponse>('/update-profil/', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateNilaiSiswa(payload: UpdateNilaiRequest): Promise<DefaultResponse> {
    return request<DefaultResponse>('/update-nilai/', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // Admin
  setupPeminatan(payload: SetupPeminatanRequest): Promise<DefaultResponse> {
    return request<DefaultResponse>('/setup-peminatan/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  eksekusiPenjurusanGlobal(): Promise<EksekusiResponse> {
    return request<EksekusiResponse>('/eksekusi-penjurusan-global/', {
      method: 'POST',
    });
  },

  getDaftarKelas(tahunAjaranId?: number | null): Promise<KelasResponse[]> {
    return request<KelasResponse[]>(
      `/daftar-kelas/${buildYearQuery(tahunAjaranId)}`
    );
  },

  getSiswaPerKelas(idKelas: number): Promise<DetailKelasResponse> {
    return request<DetailKelasResponse>(`/kelas/${idKelas}/siswa`);
  },

  getSiswaDitolak(
    tahunAjaranId?: number | null
  ): Promise<DetailKelasResponse> {
    return request<DetailKelasResponse>(
      `/siswa-ditolak/${buildYearQuery(tahunAjaranId)}`
    );
  },

  bukaKunciNilai(nisn: string): Promise<DefaultResponse> {
    return request<DefaultResponse>(
      `/buka-kunci-nilai/${encodeURIComponent(nisn)}`,
      {
        method: 'PUT',
      }
    );
  },

  resetPasswordSiswa(
    nisn: string,
    passwordBaru: string
  ): Promise<DefaultResponse> {
    return request<DefaultResponse>(
      `/reset-password-siswa/${encodeURIComponent(nisn)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ password_baru: passwordBaru }),
      }
    );
  },

  hapusSiswa(nisn: string): Promise<DefaultResponse> {
    return request<DefaultResponse>(
      `/hapus-siswa/${encodeURIComponent(nisn)}`,
      {
        method: 'DELETE',
      }
    );
  },

  cariSiswaGlobal(
    query: string,
    options?: {
      tahunAjaranId?: number | null;
      semuaTahun?: boolean;
      tampilkanSemua?: boolean;
    }
  ): Promise<ProfilSiswaResponse[]> {
    const params = new URLSearchParams({ q: query });
    if (options?.tampilkanSemua) {
      params.set('tampilkan_semua', 'true');
    }
    if (options?.semuaTahun) {
      params.set('semua_tahun', 'true');
    } else if (options?.tahunAjaranId) {
      params.set('tahun_ajaran_id', String(options.tahunAjaranId));
    }
    return request<ProfilSiswaResponse[]>(`/cari-siswa/?${params.toString()}`);
  },

  async downloadExportLaporan(
    tahunAjaranId?: number | null
  ): Promise<{ blob: Blob; filename: string }> {
    const token = localStorage.getItem('pp_token');
    const headers = new Headers();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const res = await fetch(
      `${API_BASE_URL}/export-laporan/${buildYearQuery(tahunAjaranId)}`,
      {
        method: 'GET',
        headers,
      }
    );

    if (!res.ok) {
      let msg = `Gagal mengunduh laporan (HTTP ${res.status})`;
      try {
        const errData = (await res.json()) as { detail?: string };
        if (errData?.detail) msg = errData.detail;
      } catch {
        // ignore JSON parse error
      }
      throw new ApiError(msg, res.status);
    }

    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename=([^;]+)/i);
    const filename = match
      ? match[1].replace(/["']/g, '').trim()
      : 'Laporan_Lengkap_Pemetaan_Siswa.xlsx';

    return { blob: await res.blob(), filename };
  },
};
