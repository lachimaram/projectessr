import { apiFetch, resolveUploadUrl } from "@/api";
import { Product, ScanHistoryItem, SafetyStatus } from "@/types";

interface BackendAllergenRelation {
  allergen: {
    name: string;
  };
}

interface BackendCategory {
  name: string;
}

interface BackendProduct {
  id: number;
  name: string;
  barcode: string;
  brand?: string | null;
  imageUrl?: string | null;
  ingredients?: string | null;
  category: BackendCategory;
  allergens: BackendAllergenRelation[];
}

interface BackendScanResponse {
  product: BackendProduct;
  isSafe: boolean;
  unsafeAllergens: {
    name: string;
    severity: string;
    level: string;
  }[];
  safeAlternatives?: BackendProduct[];
  scanHistoryId: number;
  scannedAt: string;
}

function normalizeProduct(product: BackendProduct): Product {
  return {
    id: String(product.id),
    name: product.name,
    barcode: product.barcode,
    brand: product.brand ?? "",
    imageUrl: resolveUploadUrl(product.imageUrl) ?? undefined,
    ingredients:
      product.ingredients?.split(",").map((value) => value.trim()) ?? [],
    category: product.category?.name ?? "Unknown",
    allergens: product.allergens.map((relation) => relation.allergen.name),
  };
}

export async function scanBarcode(barcode: string): Promise<ScanHistoryItem> {
  const response = await apiFetch<BackendScanResponse>("/scan/barcode", {
    method: "POST",
    body: { barcode },
  });

  const detectedAllergens = response.unsafeAllergens.map((item) => item.name);

  return {
    id: String(response.scanHistoryId),
    product: normalizeProduct(response.product),
    scannedAt: new Date(response.scannedAt),
    safetyStatus:
      detectedAllergens.length > 0 || !response.isSafe ? "danger" : "safe",
    detectedAllergens,
    recommendedAlternatives: (response.safeAlternatives ?? []).map(
      normalizeProduct,
    ),
  };
}

interface BackendHistoryItem {
  id: number;
  scannedAt: string;
  isSafe: boolean;
  product: BackendProduct;
  unsafeAllergens: {
    name: string;
  }[];
}

export async function fetchScanHistory(): Promise<ScanHistoryItem[]> {
  const response = await apiFetch<BackendHistoryItem[]>("/scan/history");
  return response.map((item) => {
    const detectedAllergens = item.unsafeAllergens.map(
      (allergen) => allergen.name,
    );

    return {
      id: String(item.id),
      product: normalizeProduct(item.product),
      scannedAt: new Date(item.scannedAt),
      safetyStatus:
        detectedAllergens.length > 0 || !item.isSafe ? "danger" : "safe",
      detectedAllergens,
    };
  });
}

export async function deleteScanHistoryEntry(id: string): Promise<void> {
  await apiFetch(`/scan/history/${id}`, { method: "DELETE" });
}

export async function clearScanHistory(): Promise<void> {
  await apiFetch("/scan/history", { method: "DELETE" });
}
