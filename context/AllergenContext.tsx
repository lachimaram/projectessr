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

import { useAuth } from "./AuthContext";
import { PREDEFINED_ALLERGENS } from "@/constants/allergens";
import { Colors } from "@/constants/colors";
import { fetchAllergens, BackendAllergen } from "@/services/allergenService";
import {
  addCurrentUserAllergen,
  fetchCurrentUserAllergens,
  removeCurrentUserAllergen,
} from "@/services/userService";
import {
  detectAllergenPresence,
  filterProductsByUserAllergens,
} from "@/services/productService";
import { Allergen, Product, SafetyStatus } from "@/types";

interface AllergenContextType {
  selectedAllergens: string[]; // IDs for backend sync
  selectedAllergenNames: string[]; // Names for product comparison
  selectedSeverities: Record<string, string>; // allergenId → severity
  availableAllergens: Allergen[];
  hasCompletedAllergenSetup: boolean;
  toggleAllergen: (allergenId: string, severity?: string) => Promise<void>;
  updateAllergenSeverity: (
    allergenId: string,
    severity: string,
  ) => Promise<void>;
  applyAllergenChanges: (
    nextSelected: string[],
    nextSeverities: Record<string, string>,
  ) => Promise<void>;
  isAllergenSelected: (allergenId: string) => boolean;
  isLoading: boolean;
  // Product detection methods
  checkProductForAllergens: (product: Product) => {
    hasDangerousAllergens: boolean;
    detectedAllergens: string[];
    safetyStatus: SafetyStatus;
  };
  isProductSafe: (product: Product) => boolean;
}

const AllergenContext = createContext<AllergenContextType | undefined>(
  undefined,
);

const ALLERGENS_KEY = "@allergyguard_allergens";
const ALLERGEN_SETUP_KEY = "@allergyguard_allergens_setup";

// Fallback color palette for unknown allergens
const FALLBACK_COLORS = [
  "#F59E0B",
  "#3B82F6",
  "#8B5CF6",
  "#F97316",
  "#10B981",
  "#EC4899",
  "#06B6D4",
  "#EF4444",
  "#84CC16",
  "#6366F1",
];

// Map backend allergen to frontend format
function mapBackendToFrontend(
  backend: BackendAllergen,
  index: number,
): Allergen {
  // Find matching predefined allergen for styling
  const predefined = PREDEFINED_ALLERGENS.find(
    (p) =>
      p.id.toLowerCase() === backend.slug.toLowerCase() ||
      p.name.toLowerCase() === backend.name.toLowerCase(),
  );

  // Look up color by slug in allergenColors
  const slugKey = backend.slug as keyof typeof Colors.allergenColors;
  const colorFromSlug = Colors.allergenColors[slugKey];

  const color =
    predefined?.color ||
    colorFromSlug ||
    FALLBACK_COLORS[index % FALLBACK_COLORS.length];

  return {
    id: backend.id.toString(),
    name: backend.name,
    icon: predefined?.icon || "AlertCircle",
    description: predefined?.description || `${backend.name} allergen`,
    color,
  };
}

export function AllergenProvider({ children }: { children: ReactNode }) {
  const { user, updateUser } = useAuth();
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [selectedAllergenNames, setSelectedAllergenNames] = useState<string[]>(
    [],
  );
  const [selectedSeverities, setSelectedSeverities] = useState<
    Record<string, string>
  >({});
  const [availableAllergens, setAvailableAllergens] = useState<Allergen[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCompletedAllergenSetup, setHasCompletedAllergenSetup] =
    useState(false);

  const loadAllergens = useCallback(async () => {
    try {
      // Load available allergens from backend
      const backendAllergens = await fetchAllergens();
      const filtered = backendAllergens.filter(
        (a) => a.slug !== "lait" && a.name.toLowerCase() !== "lait",
      );
      const mapped = filtered.map((a, i) => mapBackendToFrontend(a, i));
      setAvailableAllergens(mapped);

      if (user) {
        // User is logged in — fetch their allergens from backend as source of truth
        const userAllergenEntries = await fetchCurrentUserAllergens();
        const selectedIds = userAllergenEntries.map((e) => e.id);
        const selectedNames = userAllergenEntries.map((e) => e.name);
        const severities: Record<string, string> = {};
        userAllergenEntries.forEach((e) => {
          severities[e.id] = e.severity;
        });
        setSelectedAllergens(selectedIds);
        setSelectedAllergenNames(selectedNames);
        setSelectedSeverities(severities);
        await AsyncStorage.setItem(ALLERGENS_KEY, JSON.stringify(selectedIds));

        const storedSetup = await AsyncStorage.getItem(ALLERGEN_SETUP_KEY);
        setHasCompletedAllergenSetup(
          selectedIds.length > 0 || JSON.parse(storedSetup ?? "false"),
        );
      } else {
        // Not logged in — try AsyncStorage, but only accept numeric IDs
        const stored = await AsyncStorage.getItem(ALLERGENS_KEY);
        if (stored) {
          const storedIds = (JSON.parse(stored) as string[]).filter((id) =>
            /^\d+$/.test(id),
          );
          setSelectedAllergens(storedIds);
          const storedNames = storedIds
            .map((id) => mapped.find((a) => a.id === id)?.name)
            .filter(Boolean) as string[];
          setSelectedAllergenNames(storedNames);
        }

        const storedSetup = await AsyncStorage.getItem(ALLERGEN_SETUP_KEY);
        setHasCompletedAllergenSetup(JSON.parse(storedSetup ?? "false"));
      }
    } catch (error) {
      console.error("Error loading allergens:", error);
      console.log(
        "Falling back to predefined allergens due to backend unavailability",
      );
      // Fallback to predefined allergens
      setAvailableAllergens(PREDEFINED_ALLERGENS);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAllergens();
  }, [loadAllergens]);

  const toggleAllergen = useCallback(
    async (allergenId: string, severity: string = "intolerance") => {
      const isSelected = selectedAllergens.includes(allergenId);
      const nextSelection = isSelected
        ? selectedAllergens.filter((id) => id !== allergenId)
        : [...selectedAllergens, allergenId];

      const nextNames = isSelected
        ? selectedAllergenNames.filter(
            (name) =>
              name !==
              availableAllergens.find((a) => a.id === allergenId)?.name,
          )
        : ([
            ...selectedAllergenNames,
            availableAllergens.find((a) => a.id === allergenId)?.name,
          ].filter(Boolean) as string[]);

      const nextSeverities = { ...selectedSeverities };
      if (isSelected) {
        delete nextSeverities[allergenId];
      } else {
        nextSeverities[allergenId] = severity;
      }

      setSelectedAllergens(nextSelection);
      setSelectedAllergenNames(nextNames);
      setSelectedSeverities(nextSeverities);
      setHasCompletedAllergenSetup(true);
      await AsyncStorage.setItem(ALLERGENS_KEY, JSON.stringify(nextSelection));
      await AsyncStorage.setItem(ALLERGEN_SETUP_KEY, JSON.stringify(true));

      // Update user profile with allergen names
      await updateUser({ allergens: nextNames });

      try {
        if (isSelected) {
          await removeCurrentUserAllergen(allergenId);
        } else {
          await addCurrentUserAllergen(allergenId, severity);
        }
      } catch (error) {
        console.warn("Unable to sync allergen with backend:", error);
        setSelectedAllergens(selectedAllergens);
        setSelectedAllergenNames(selectedAllergenNames);
        setSelectedSeverities(selectedSeverities);
        await AsyncStorage.setItem(
          ALLERGENS_KEY,
          JSON.stringify(selectedAllergens),
        );
        await updateUser({ allergens: selectedAllergenNames });
        throw error;
      }
    },
    [
      selectedAllergens,
      selectedAllergenNames,
      selectedSeverities,
      availableAllergens,
      updateUser,
    ],
  );

  const updateAllergenSeverity = useCallback(
    async (allergenId: string, severity: string) => {
      const prevSeverities = selectedSeverities;
      setSelectedSeverities({ ...selectedSeverities, [allergenId]: severity });
      try {
        await addCurrentUserAllergen(allergenId, severity);
      } catch (error) {
        console.warn("Unable to update severity on backend:", error);
        setSelectedSeverities(prevSeverities);
        throw error;
      }
    },
    [selectedSeverities],
  );

  const applyAllergenChanges = useCallback(
    async (nextSelected: string[], nextSeverities: Record<string, string>) => {
      const previousSelected = selectedAllergens;
      const previousNames = selectedAllergenNames;
      const previousSeverities = selectedSeverities;
      const nextNames = nextSelected
        .map((id) => availableAllergens.find((a) => a.id === id)?.name)
        .filter(Boolean) as string[];

      setSelectedAllergens(nextSelected);
      setSelectedAllergenNames(nextNames);
      setSelectedSeverities(nextSeverities);
      setHasCompletedAllergenSetup(true);
      await AsyncStorage.setItem(ALLERGENS_KEY, JSON.stringify(nextSelected));
      await AsyncStorage.setItem(ALLERGEN_SETUP_KEY, JSON.stringify(true));
      await updateUser({ allergens: nextNames });

      try {
        const toRemove = previousSelected.filter(
          (id) => !nextSelected.includes(id),
        );
        const toAdd = nextSelected.filter(
          (id) => !previousSelected.includes(id),
        );
        const toUpdate = nextSelected.filter(
          (id) =>
            previousSelected.includes(id) &&
            nextSeverities[id] !== previousSeverities[id],
        );

        for (const allergenId of toRemove) {
          await removeCurrentUserAllergen(allergenId);
        }
        for (const allergenId of toAdd) {
          await addCurrentUserAllergen(
            allergenId,
            nextSeverities[allergenId] ?? "intolerance",
          );
        }
        for (const allergenId of toUpdate) {
          await addCurrentUserAllergen(allergenId, nextSeverities[allergenId]);
        }
      } catch (error) {
        console.warn("Unable to apply allergen changes on backend:", error);
        setSelectedAllergens(previousSelected);
        setSelectedAllergenNames(previousNames);
        setSelectedSeverities(previousSeverities);
        await AsyncStorage.setItem(
          ALLERGENS_KEY,
          JSON.stringify(previousSelected),
        );
        await updateUser({ allergens: previousNames });
        throw error;
      }
    },
    [
      selectedAllergens,
      selectedAllergenNames,
      selectedSeverities,
      availableAllergens,
      updateUser,
    ],
  );

  const isAllergenSelected = useCallback(
    (allergenId: string) => {
      return selectedAllergens.includes(allergenId);
    },
    [selectedAllergens],
  );

  // Check if a product contains any of the user's selected allergens
  const checkProductForAllergens = useCallback(
    (product: Product) => {
      return detectAllergenPresence(product, selectedAllergenNames);
    },
    [selectedAllergenNames],
  );

  // Determine if a product is safe for the user
  const isProductSafe = useCallback(
    (product: Product) => {
      return !detectAllergenPresence(product, selectedAllergenNames)
        .hasDangerousAllergens;
    },
    [selectedAllergenNames],
  );

  const value = useMemo(
    () => ({
      selectedAllergens,
      selectedAllergenNames,
      selectedSeverities,
      availableAllergens,
      hasCompletedAllergenSetup,
      toggleAllergen,
      updateAllergenSeverity,
      applyAllergenChanges,
      isAllergenSelected,
      isLoading,
      checkProductForAllergens,
      isProductSafe,
    }),
    [
      selectedAllergens,
      selectedAllergenNames,
      selectedSeverities,
      availableAllergens,
      hasCompletedAllergenSetup,
      toggleAllergen,
      updateAllergenSeverity,
      isAllergenSelected,
      isLoading,
      checkProductForAllergens,
      isProductSafe,
    ],
  );

  return (
    <AllergenContext.Provider value={value}>
      {children}
    </AllergenContext.Provider>
  );
}

export function useAllergens() {
  const context = useContext(AllergenContext);
  if (context === undefined) {
    throw new Error("useAllergens must be used within an AllergenProvider");
  }
  return context;
}

/**
 * Hook to detect allergens in products based on user's selected allergens
 * Usage:
 *   const { checkProduct, isProductSafe } = useAllergenDetection();
 *   const result = checkProduct(product);
 *   if (!isProductSafe(product)) {
 *     console.log("Product contains dangerous allergens:", result.detectedAllergens);
 *   }
 */
export function useAllergenDetection() {
  const { checkProductForAllergens, isProductSafe } = useAllergens();

  return {
    // Check product for allergen presence
    checkProduct: checkProductForAllergens,
    // Verify if product is safe
    isProductSafe,
  };
}

// Keep for backward compatibility
export { PREDEFINED_ALLERGENS };
