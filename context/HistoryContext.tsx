import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
  useMemo,
} from "react";

import { useAllergens } from "./AllergenContext";
import { useAuth } from "./AuthContext";
import { ScanHistoryItem, Product, SafetyStatus } from "@/types";
import {
  fetchScanHistory,
  deleteScanHistoryEntry,
  clearScanHistory,
  scanBarcode,
} from "@/services/scanService";

interface HistoryContextType {
  history: ScanHistoryItem[];
  addScan: (barcode: string) => Promise<ScanHistoryItem>;
  deleteEntry: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  getSafetyStatus: (product: Product) => {
    status: SafetyStatus;
    detectedAllergens: string[];
  };
}

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

const HISTORY_KEY = "@allergyguard_history";

function dedupeHistoryItems(items: ScanHistoryItem[]): ScanHistoryItem[] {
  const seen = new Set<string>();

  return [...items]
    .sort((a, b) => b.scannedAt.getTime() - a.scannedAt.getTime())
    .filter((item) => {
      const key = item.product?.id || item.product?.barcode || item.id;
      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
}

export function HistoryProvider({ children }: { children: ReactNode }) {
  const { selectedAllergenNames } = useAllergens();
  const { user } = useAuth();
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);

  const normalizeHistoryItem = useCallback(
    (item: ScanHistoryItem): ScanHistoryItem => {
      const selectedNames = new Set(
        selectedAllergenNames.map((name) => name.toLowerCase()),
      );

      const liveDetected = (item.product?.allergens ?? []).filter((allergen) =>
        selectedNames.has(allergen.toLowerCase()),
      );

      const detectedAllergens =
        selectedNames.size > 0 ? liveDetected : (item.detectedAllergens ?? []);

      let safetyStatus: SafetyStatus = "safe";
      if (detectedAllergens.length > 0) {
        const hasNonTraces = detectedAllergens.some((allergenName) => {
          const detail = item.product?.allergenDetails?.find(
            (d) => d.name.toLowerCase() === allergenName.toLowerCase(),
          );
          if (!detail) return true;
          return detail.level === "present" || detail.level === "fort";
        });
        safetyStatus = hasNonTraces ? "danger" : "warning";
      }

      return {
        ...item,
        detectedAllergens,
        safetyStatus,
      };
    },
    [selectedAllergenNames],
  );

  const loadHistory = useCallback(async () => {
    const stored = await AsyncStorage.getItem(HISTORY_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as ScanHistoryItem[];
      const normalizedHistory = dedupeHistoryItems(
        parsed.map((item) =>
          normalizeHistoryItem({
            ...item,
            scannedAt: new Date(item.scannedAt),
          }),
        ),
      );

      setHistory(normalizedHistory);
      await AsyncStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(normalizedHistory),
      );
    }

    if (!user?.id) {
      return;
    }

    try {
      const backendHistory = dedupeHistoryItems(
        (await fetchScanHistory()).map(normalizeHistoryItem),
      );
      setHistory(backendHistory);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(backendHistory));
    } catch (error) {
      console.warn("Unable to load backend history, using local cache.", error);
    }
  }, [normalizeHistoryItem, user?.id]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const getSafetyStatus = useCallback(
    (
      product: Product,
    ): { status: SafetyStatus; detectedAllergens: string[] } => {
      if (!product.allergens || product.allergens.length === 0) {
        return { status: "safe", detectedAllergens: [] };
      }

      const selectedNames = new Set(
        selectedAllergenNames.map((name) => name.toLowerCase()),
      );

      const detectedAllergens = product.allergens.filter((allergen) =>
        selectedNames.has(allergen.toLowerCase()),
      );

      if (detectedAllergens.length === 0) {
        return { status: "safe", detectedAllergens: [] };
      }

      // Check levels: if any detected allergen is present/fort => danger, if all traces => warning
      const hasNonTraces = detectedAllergens.some((allergenName) => {
        const detail = product.allergenDetails?.find(
          (d) => d.name.toLowerCase() === allergenName.toLowerCase(),
        );
        // if detail exists and level is traces => not danger
        // if no detail found => assume present (danger)
        if (!detail) return true;
        return detail.level === "present" || detail.level === "fort";
      });

      return {
        status: hasNonTraces ? "danger" : "warning",
        detectedAllergens,
      };
    },
    [selectedAllergenNames],
  );

  const addScan = useCallback(
    async (barcode: string) => {
      const scanned = normalizeHistoryItem(await scanBarcode(barcode));

      setHistory((prev) => {
        const updated = dedupeHistoryItems([
          scanned,
          ...prev.map(normalizeHistoryItem),
        ]);
        void AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
        return updated;
      });

      return scanned;
    },
    [normalizeHistoryItem],
  );

  const deleteEntry = useCallback(async (id: string) => {
    await deleteScanHistoryEntry(id);
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      void AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    await clearScanHistory();
    setHistory([]);
    await AsyncStorage.removeItem(HISTORY_KEY);
  }, []);

  const value = useMemo(
    () => ({
      history,
      addScan,
      deleteEntry,
      clearHistory,
      getSafetyStatus,
    }),
    [history, addScan, deleteEntry, clearHistory, getSafetyStatus],
  );

  return (
    <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>
  );
}

export function useHistory() {
  const context = useContext(HistoryContext);
  if (context === undefined) {
    throw new Error("useHistory must be used within a HistoryProvider");
  }
  return context;
}
