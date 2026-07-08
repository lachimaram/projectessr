import { apiFetch, resolveUploadUrl } from "@/api";
import { Product, SafetyStatus } from "@/types";

interface BackendAllergenRelation {
  allergen: {
    name: string;
  };
  level?: string;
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

interface ProductsResponse {
  data: BackendProduct[];
  total: number;
  page: number;
  pages: number;
}

function normalizeProduct(product: BackendProduct): Product {
  return {
    id: String(product.id),
    name: product.name,
    barcode: product.barcode,
    brand: product.brand ?? "",
    imageUrl: resolveUploadUrl(product.imageUrl),
    ingredients:
      product.ingredients?.split(",").map((value) => value.trim()) ?? [],
    category: product.category?.name ?? "Unknown",
    allergens: product.allergens.map((relation) => relation.allergen.name),
    allergenDetails: product.allergens.map((relation) => ({
      name: relation.allergen.name,
      level: relation.level ?? "present",
    })),
  };
}

// Detect if a product contains any of the user's selected allergens
export function detectAllergenPresence(
  product: Product,
  selectedAllergenNames: string[],
): {
  hasDangerousAllergens: boolean;
  detectedAllergens: string[];
  safetyStatus: SafetyStatus;
} {
  const detectedAllergens = product.allergens.filter((allergen) =>
    selectedAllergenNames.some(
      (selected) => selected.toLowerCase() === allergen.toLowerCase(),
    ),
  );

  const hasDangerousAllergens = detectedAllergens.length > 0;
  const safetyStatus: SafetyStatus = hasDangerousAllergens ? "danger" : "safe";

  return {
    hasDangerousAllergens,
    detectedAllergens,
    safetyStatus,
  };
}

export async function fetchProducts(
  search?: string,
  categoryId?: number,
  brand?: string,
): Promise<Product[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (categoryId) params.set("categoryId", String(categoryId));
  if (brand) params.set("brand", brand);
  params.set("limit", "200");
  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await apiFetch<ProductsResponse>(`/products${query}`);
  return response.data.map(normalizeProduct);
}

export async function fetchProductById(id: string): Promise<Product> {
  const response = await apiFetch<BackendProduct>(`/products/${id}`);
  return normalizeProduct(response);
}

export async function fetchProductByBarcode(barcode: string): Promise<Product> {
  const response = await apiFetch<BackendProduct>(
    `/products/barcode/${barcode}`,
  );
  return normalizeProduct(response);
}

export async function fetchProductAlternatives(
  productId: string,
): Promise<Product[]> {
  const response = await apiFetch<BackendProduct[]>(
    `/alternatives/product/${productId}`,
  );
  return response.map(normalizeProduct);
}

// Filter products based on user's selected allergens
export async function filterProductsByUserAllergens(
  selectedAllergenNames: string[],
): Promise<{
  dangerousProducts: Product[];
  safeProducts: Product[];
}> {
  const products = await fetchProducts();

  const dangerousProducts: Product[] = [];
  const safeProducts: Product[] = [];

  products.forEach((product) => {
    const { hasDangerousAllergens } = detectAllergenPresence(
      product,
      selectedAllergenNames,
    );

    if (hasDangerousAllergens) {
      dangerousProducts.push(product);
    } else {
      safeProducts.push(product);
    }
  });

  return {
    dangerousProducts,
    safeProducts,
  };
}
