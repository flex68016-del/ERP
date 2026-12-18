import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { Branch, Paginated } from "@/lib/types";

const BRANCH_KEY = "chb_branch_id";

interface BranchContextValue {
  branches: Branch[];
  currentBranch: Branch | null;
  setCurrentBranchId: (id: number | null) => void;
  loading: boolean;
}

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({ children }: { children: ReactNode }) {
  const [branchId, setBranchId] = useState<number | null>(() => {
    const raw = localStorage.getItem(BRANCH_KEY);
    const n = raw ? Number(raw) : null;
    return n && Number.isFinite(n) ? n : null;
  });

  const { data, isLoading } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Branch> | Branch[]>("/branches");
      // l'API peut renvoyer {data: [...]} ou {data: {data: [...]}}
      const payload = res.data;
      if (Array.isArray(payload)) return payload;
      if (payload && typeof payload === "object" && "data" in payload) {
        const inner = (payload as { data?: unknown }).data;
        return Array.isArray(inner) ? (inner as Branch[]) : [];
      }
      return [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const branches = useMemo(() => data ?? [], [data]);

  const currentBranch = useMemo(() => {
    if (!branches.length) return null;
    return branches.find((b) => b.id === branchId) ?? branches[0];
  }, [branches, branchId]);

  const setCurrentBranchId = useCallback((id: number | null) => {
    setBranchId(id);
    if (id) localStorage.setItem(BRANCH_KEY, String(id));
    else localStorage.removeItem(BRANCH_KEY);
  }, []);

  const value = useMemo(
    () => ({ branches, currentBranch, setCurrentBranchId, loading: isLoading }),
    [branches, currentBranch, setCurrentBranchId, isLoading]
  );

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}

export function useBranch(): BranchContextValue {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error("useBranch doit être utilisé dans <BranchProvider>");
  return ctx;
}
