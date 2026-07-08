import { apiFetch, resolveUploadUrl } from "@/api";
import { UserRole } from "@/types";

export interface AdminCategory {
  id: number;
  name: string;
  parentId: number | null;
  children?: AdminCategory[];
}

export interface AdminAllergen {
  id: number;
  name: string;
  slug: string;
}

export interface AdminProductAllergen {
  allergenId: number;
  level: string;
  allergen: {
    id: number;
    name: string;
    slug: string;
  };
}

export interface AdminProduct {
  id: number;
  name: string;
  barcode: string;
  isActive: boolean;
  brand?: string | null;
  imageUrl?: string | null;
  ingredients?: string | null;
  categoryId: number;
  category?: {
    id: number;
    name: string;
    parentId?: number | null;
  };
  allergens?: AdminProductAllergen[];
}

export interface AdminAlternativeLink {
  id: number;
  safeProduct: AdminProduct;
}

export interface AdminSubmission {
  id: number;
  name?: string | null;
  brand?: string | null;
  barcode?: string | null;
  imageUrl?: string | null;
  ingredients?: string | null;
  categoryId?: number | null;
  status: string;
  submittedAt: string;
  submittedBy?: {
    name?: string | null;
    email: string;
  };
  category?: {
    name: string;
  } | null;
  allergens?: {
    allergenId: number;
    level: string;
    allergen?: { id: number; name: string; slug: string };
  }[];
  images?: { id: number; url: string }[];
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: UserRole;
  createdAt: string;
}

export interface AdminScanHistoryRow {
  id: number;
  scannedAt: string;
  isSafe: boolean;
  user?: {
    name?: string | null;
    email?: string | null;
  };
  product?: {
    name?: string | null;
    brand?: string | null;
  };
}

export interface AdminUserScanRow {
  id: number;
  scannedAt: string;
  isSafe: boolean;
  product?: {
    id?: number | null;
    name?: string | null;
    brand?: string | null;
    barcode?: string | null;
  };
}

export interface AdminActivitySummary {
  usersCount: number;
  productsCount: number;
  allergensCount: number;
  categoriesCount: number;
  alternativesCount: number;
  scansCount: number;
  pendingSubmissions: number;
}

export async function fetchAdminActivity(): Promise<{
  summary: AdminActivitySummary;
  recentActivity: unknown[];
}> {
  return apiFetch("/admin/activity");
}

export async function fetchAdminProducts(): Promise<AdminProduct[]> {
  const response = await apiFetch<{
    data: AdminProduct[];
  }>("/admin/products?limit=200");

  return response.data.map((product) => ({
    ...product,
    imageUrl: resolveUploadUrl(product.imageUrl),
  }));
}

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  return apiFetch("/categories");
}

export async function createAdminCategory(
  name: string,
  parentId?: number | null,
): Promise<AdminCategory> {
  return apiFetch("/categories", {
    method: "POST",
    body: JSON.stringify({ name, parentId: parentId ?? null }),
  });
}

export async function updateAdminCategory(
  id: number,
  name: string,
  parentId?: number | null,
): Promise<AdminCategory> {
  return apiFetch(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify({ name, parentId: parentId ?? null }),
  });
}

export async function deleteAdminCategory(id: number): Promise<void> {
  await apiFetch(`/categories/${id}`, { method: "DELETE" });
}

export async function fetchAdminAllergens(): Promise<AdminAllergen[]> {
  return apiFetch("/allergens");
}

export async function saveAdminProduct(
  payload: {
    name: string;
    barcode: string;
    brand?: string;
    ingredients?: string;
    categoryId: number;
    imageUrl?: string;
  },
  productId?: number,
): Promise<AdminProduct> {
  const isLocalImage =
    !!payload.imageUrl && /^(file|content|ph):/i.test(payload.imageUrl);

  if (isLocalImage && payload.imageUrl) {
    const extension = payload.imageUrl.split(".").pop()?.toLowerCase();
    const mimeType =
      extension === "png"
        ? "image/png"
        : extension === "heic" || extension === "heif"
          ? "image/heic"
          : "image/jpeg";
    const formData = new FormData();
    formData.append("name", payload.name);
    formData.append("barcode", payload.barcode);
    formData.append("brand", payload.brand ?? "");
    formData.append("ingredients", payload.ingredients ?? "");
    formData.append("categoryId", String(payload.categoryId));
    if (payload.imageUrl) {
      formData.append("imageUrl", payload.imageUrl);
    }
    formData.append("image", {
      uri: payload.imageUrl,
      name: `product-${Date.now()}.${extension || "jpg"}`,
      type: mimeType,
    } as unknown as Blob);

    return apiFetch(productId ? `/products/${productId}` : "/products", {
      method: productId ? "PUT" : "POST",
      body: formData,
      headers: {},
    });
  }

  return apiFetch(productId ? `/products/${productId}` : "/products", {
    method: productId ? "PUT" : "POST",
    body: payload,
  });
}

export async function deleteAdminProduct(productId: number): Promise<void> {
  await apiFetch(`/products/${productId}`, { method: "DELETE" });
}

export async function setAdminProductActive(
  productId: number,
  isActive: boolean,
): Promise<AdminProduct> {
  return apiFetch(`/admin/products/${productId}/active`, {
    method: "PATCH",
    body: { isActive },
  });
}

export async function assignProductAllergen(
  productId: number,
  allergenId: number,
  level: string,
): Promise<void> {
  await apiFetch(`/products/${productId}/allergens`, {
    method: "POST",
    body: { allergenId, level },
  });
}

export async function removeProductAllergen(
  productId: number,
  allergenId: number,
): Promise<void> {
  await apiFetch(`/products/${productId}/allergens/${allergenId}`, {
    method: "DELETE",
  });
}

export async function fetchProductAlternativesAdmin(
  productId: number,
): Promise<AdminProduct[]> {
  return apiFetch(`/alternatives/product/${productId}`);
}

export async function fetchAdminAlternativeLinks(
  productId: number,
): Promise<AdminAlternativeLink[]> {
  return apiFetch(`/alternatives/admin/product/${productId}`);
}

export async function deleteAdminAlternative(
  alternativeId: number,
): Promise<void> {
  await apiFetch(`/alternatives/${alternativeId}`, { method: "DELETE" });
}

export async function linkProductAlternative(
  unsafeProductId: number,
  safeProductId: number,
): Promise<void> {
  await apiFetch("/alternatives", {
    method: "POST",
    body: { unsafeProductId, safeProductId },
  });
}

export async function fetchAdminSubmissions(): Promise<AdminSubmission[]> {
  return apiFetch("/admin/submissions");
}

export async function fetchAdminSubmissionDetail(
  id: number,
): Promise<AdminSubmission> {
  const sub = await apiFetch<AdminSubmission>(`/admin/submissions/${id}`);
  return {
    ...sub,
    imageUrl: resolveUploadUrl(sub.imageUrl),
    images: (sub.images ?? []).map((img) => ({
      ...img,
      url: resolveUploadUrl(img.url) ?? img.url,
    })),
  };
}

export async function approveAdminSubmission(
  id: number,
  overrides?: {
    name?: string;
    brand?: string;
    barcode?: string;
    ingredients?: string;
    categoryId?: number;
    allergens?: { allergenId: number; level: string }[];
    alternatives?: number[];
  },
): Promise<void> {
  await apiFetch(`/admin/submissions/${id}/approve`, {
    method: "POST",
    body: overrides ?? {},
  });
}

export async function rejectAdminSubmission(
  id: number,
  reason: string,
): Promise<void> {
  await apiFetch(`/admin/submissions/${id}/reject`, {
    method: "POST",
    body: { reason },
  });
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  const users = await apiFetch<AdminUserRow[]>("/admin/users");
  return users.map((user) => ({
    ...user,
    avatarUrl: resolveUploadUrl(user.avatarUrl),
  }));
}

export async function deleteAdminUser(userId: number): Promise<void> {
  await apiFetch(`/admin/users/${userId}`, {
    method: "DELETE",
  });
}

export async function fetchAdminScanHistory(): Promise<AdminScanHistoryRow[]> {
  return apiFetch("/admin/scan-history?limit=30");
}

export async function fetchAdminUserScans(
  userId: number,
): Promise<AdminUserScanRow[]> {
  return apiFetch(`/admin/users/${userId}/scans`);
}
