import { Redirect } from "expo-router";

import { useAuth } from "@/context/AuthContext";
import { useAllergens } from "@/context/AllergenContext";

export default function Index() {
  const {
    isLoading,
    isAuthenticated,
    hasCompletedOnboarding,
    hasAcceptedDisclaimer,
  } = useAuth();
  const { isLoading: allergensLoading, hasCompletedAllergenSetup } =
    useAllergens();

  if (isLoading || allergensLoading) {
    return null;
  }

  // Force onboarding flow first
  if (!hasCompletedOnboarding) {
    return <Redirect href={"/onboarding" as any} />;
  }

  // Already logged in → go straight to the right screen
  if (isAuthenticated) {
    if (!hasAcceptedDisclaimer) {
      return <Redirect href={"/disclaimer" as any} />;
    }
    if (!hasCompletedAllergenSetup) {
      return <Redirect href="/selectAllergies" />;
    }
    return <Redirect href="/scan" />;
  }

  return <Redirect href="/login" />;
}
