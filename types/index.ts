export type SafetyStatus = "safe" | "warning" | "danger" | "unknown";
export type UserRole = "user" | "admin";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface Allergen {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
}

export interface AllergenDetail {
  name: string;
  level: string;
}

export interface Product {
  id: string;
  name: string;
  barcode: string;
  category: string;
  ingredients: string[];
  allergens: string[];
  allergenDetails: AllergenDetail[];
  imageUrl?: string;
  brand?: string;
}

export interface ScanHistoryItem {
  id: string;
  product: Product;
  scannedAt: Date;
  safetyStatus: SafetyStatus;
  detectedAllergens: string[];
  recommendedAlternatives?: Product[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: UserRole;
  allergens: string[];
  hasAcceptedDisclaimer: boolean;
  createdAt?: Date;
}

export interface ProductSubmission {
  id: string;
  name?: string;
  brand?: string;
  barcode?: string;
  ingredients?: string;
  categoryId?: number;
  allergens?: {
    allergenId: number;
    level: string;
    allergen?: {
      id: number;
      name: string;
      slug: string;
    };
  }[];
  images?: { id: number; url: string }[];
  imageUrl?: string;
  submittedBy?: {
    name?: string | null;
    email: string;
  };
  submittedAt: string;
  status: SubmissionStatus;
  rejectionReason?: string;
}

export interface EmergencyContact {
  name: string;
  number: string;
  description: string;
}

export interface SafetyTip {
  id: string;
  title: string;
  content: string;
  icon: string;
}
