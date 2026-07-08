import { apiFetch } from "@/api";

export interface BackendAllergen {
  id: number;
  name: string;
  slug: string;
  iconUrl?: string;
}

export async function fetchAllergens(): Promise<BackendAllergen[]> {
  return apiFetch<BackendAllergen[]>("/allergens");
}
