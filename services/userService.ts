import { apiFetch, resolveUploadUrl } from "@/api";
import { User, UserRole } from "@/types";

export interface BackendUser {
  id: number;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

interface BackendAllergenRow {
  allergen: {
    id: number;
    name: string;
  };
  severity: string;
}

export interface UserAllergenEntry {
  id: string;
  name: string;
  severity: string;
}

export async function fetchCurrentUser(): Promise<BackendUser> {
  return apiFetch<BackendUser>("/users/me");
}

export async function fetchCurrentUserAllergens(): Promise<
  UserAllergenEntry[]
> {
  const response = await apiFetch<BackendAllergenRow[]>("/users/me/allergens");
  return response.map((row) => ({
    id: row.allergen.id.toString(),
    name: row.allergen.name,
    severity: row.severity ?? "intolerance",
  }));
}

export async function addCurrentUserAllergen(
  allergenId: string,
  severity: string = "intolerance",
): Promise<string> {
  const response = await apiFetch<BackendAllergenRow>("/users/me/allergens", {
    method: "POST",
    body: { allergenId, severity },
  });
  return response.allergen.name;
}

export async function removeCurrentUserAllergen(
  allergenId: string,
): Promise<void> {
  await apiFetch(`/users/me/allergens/${allergenId}`, {
    method: "DELETE",
  });
}

export async function updateCurrentUser(
  updates: Partial<
    Pick<User, "name" | "email" | "hasAcceptedDisclaimer" | "avatarUrl"> & {
      password?: string;
    }
  >,
): Promise<BackendUser> {
  return apiFetch<BackendUser>("/users/me", {
    method: "PUT",
    body: {
      ...updates,
      avatarUrl: updates.avatarUrl,
    },
  });
}

export async function uploadCurrentUserAvatar(
  imageUri: string,
): Promise<BackendUser> {
  const formData = new FormData();
  formData.append("avatar", {
    uri: imageUri,
    name: `avatar-${Date.now()}.jpg`,
    type: "image/jpeg",
  } as unknown as Blob);

  return apiFetch<BackendUser>("/users/me/avatar", {
    method: "POST",
    body: formData,
    headers: {},
  });
}

export function getUserAvatarUrl(
  user?: Pick<BackendUser, "avatarUrl"> | null,
): string | undefined {
  return resolveUploadUrl(user?.avatarUrl);
}
