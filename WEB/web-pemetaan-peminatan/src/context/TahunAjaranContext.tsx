import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../services/api';
import type { TahunAjaranSummary } from '../types/api';
import { useAuth } from './AuthContext';

interface TahunAjaranContextValue {
  tahunList: TahunAjaranSummary[];
  activeTahun: TahunAjaranSummary | null;
  selectedTahun: TahunAjaranSummary | null;
  selectedTahunId: number | null;
  isViewingArchive: boolean;
  loadingTahun: boolean;
  setSelectedTahunId: (id: number) => void;
  selectActiveTahun: () => void;
  refreshTahunList: (selectId?: number) => Promise<void>;
}

const TahunAjaranContext = createContext<TahunAjaranContextValue | null>(null);

export function TahunAjaranProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const isAdmin = session?.role === 'admin';

  const [tahunList, setTahunList] = useState<TahunAjaranSummary[]>([]);
  const [selectedTahunId, setSelectedTahunIdState] = useState<number | null>(
    null
  );
  const [loadingTahun, setLoadingTahun] = useState(false);

  const refreshTahunList = useCallback(
    async (selectId?: number) => {
      if (!isAdmin) {
        setTahunList([]);
        setSelectedTahunIdState(null);
        return;
      }

      setLoadingTahun(true);
      try {
        const list = await api.getDaftarTahunAjaran();
        setTahunList(list);

        setSelectedTahunIdState((prev) => {
          if (selectId && list.some((t) => t.id_tahun_ajaran === selectId)) {
            return selectId;
          }
          if (prev && list.some((t) => t.id_tahun_ajaran === prev)) {
            return prev;
          }
          const active = list.find((t) => t.is_active) ?? list[0];
          return active ? active.id_tahun_ajaran : null;
        });
      } catch {
        // Keep current list on transient error
      } finally {
        setLoadingTahun(false);
      }
    },
    [isAdmin]
  );

  useEffect(() => {
    refreshTahunList();
  }, [refreshTahunList]);

  const activeTahun = useMemo(
    () => tahunList.find((t) => t.is_active) ?? null,
    [tahunList]
  );

  const selectedTahun = useMemo(
    () =>
      tahunList.find((t) => t.id_tahun_ajaran === selectedTahunId) ??
      activeTahun,
    [tahunList, selectedTahunId, activeTahun]
  );

  const setSelectedTahunId = useCallback((id: number) => {
    setSelectedTahunIdState(id);
  }, []);

  const selectActiveTahun = useCallback(() => {
    if (activeTahun) {
      setSelectedTahunIdState(activeTahun.id_tahun_ajaran);
    }
  }, [activeTahun]);

  const isViewingArchive = Boolean(selectedTahun && !selectedTahun.is_active);

  const value = useMemo<TahunAjaranContextValue>(
    () => ({
      tahunList,
      activeTahun,
      selectedTahun,
      selectedTahunId: selectedTahun?.id_tahun_ajaran ?? null,
      isViewingArchive,
      loadingTahun,
      setSelectedTahunId,
      selectActiveTahun,
      refreshTahunList,
    }),
    [
      tahunList,
      activeTahun,
      selectedTahun,
      isViewingArchive,
      loadingTahun,
      setSelectedTahunId,
      selectActiveTahun,
      refreshTahunList,
    ]
  );

  return (
    <TahunAjaranContext.Provider value={value}>
      {children}
    </TahunAjaranContext.Provider>
  );
}

export function useTahunAjaran(): TahunAjaranContextValue {
  const ctx = useContext(TahunAjaranContext);
  if (!ctx) {
    throw new Error('useTahunAjaran must be used inside TahunAjaranProvider');
  }
  return ctx;
}
