import { apiFetch, API_BASE_URL } from "@/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_TOKEN_KEY = "@allergyguard_token";

export interface MySubmission {
  id: number;
  name?: string | null;
  barcode?: string | null;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  rejectionReason?: string | null;
  productId?: number | null;
  product?: {
    id: number;
    name: string;
    barcode: string;
  } | null;
}

export type CreateSubmissionResult =
  | { ok: true }
  | {
      ok: false;
      code: "product_exists" | "submission_pending";
      message: string;
      productId?: number;
      submissionId?: number;
    };

export async function uploadSubmissionImage(uri: string): Promise<string> {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  const ext = uri.split(".").pop()?.toLowerCase() || "jpg";
  const mimeType =
    ext === "png" ? "image/png" : ext === "heic" ? "image/heic" : "image/jpeg";

  const formData = new FormData();
  formData.append("image", {
    uri,
    name: `submission-${Date.now()}.${ext}`,
    type: mimeType,
  } as unknown as Blob);

  const response = await fetch(`${API_BASE_URL}/submissions/upload-image`, {
    method: "POST",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: formData,
  });

  if (!response.ok) throw new Error("Échec du téléchargement de l'image");
  const data = (await response.json()) as { imageUrl: string };
  return data.imageUrl;
}

export async function uploadSubmissionImages(
  uris: string[],
): Promise<string[]> {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  const formData = new FormData();

  for (const uri of uris) {
    const ext = uri.split(".").pop()?.toLowerCase() || "jpg";
    const mimeType =
      ext === "png"
        ? "image/png"
        : ext === "heic"
          ? "image/heic"
          : "image/jpeg";
    formData.append("images", {
      uri,
      name: `submission-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`,
      type: mimeType,
    } as unknown as Blob);
  }

  const response = await fetch(`${API_BASE_URL}/submissions/upload-images`, {
    method: "POST",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: formData,
  });

  if (!response.ok) throw new Error("Échec du téléchargement des images");
  const data = (await response.json()) as { imageUrls: string[] };
  return data.imageUrls;
}

export async function createSubmission(payload: {
  name: string;
  barcode: string;
  imageUrls: string[];
  allergens?: { allergenId: number; level?: string }[];
}): Promise<CreateSubmissionResult> {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);

  const response = await fetch(`${API_BASE_URL}/submissions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as {
    error?: string;
    message?: string;
    product?: { id?: number };
    submissionId?: number;
  } | null;

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 409) {
    const message =
      data?.error || data?.message || "Soumission en doublon détectée.";
    const hasProductId = Number.isInteger(data?.product?.id);

    return {
      ok: false,
      code: hasProductId ? "product_exists" : "submission_pending",
      message,
      productId: hasProductId ? Number(data?.product?.id) : undefined,
      submissionId: data?.submissionId,
    };
  }

  throw new Error(
    data?.error || data?.message || "Impossible d'envoyer la demande.",
  );
}

export async function fetchMySubmissions(): Promise<MySubmission[]> {
  return apiFetch<MySubmission[]>("/submissions/mine");
}
