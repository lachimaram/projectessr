import { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { AlertTriangle, Check, FileText } from "lucide-react-native";
import { Redirect, router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useAllergens } from "@/context/AllergenContext";
import { DISCLAIMER_WARNINGS } from "@/constants/allergens";

export default function DisclaimerScreen() {
  const {
    acceptDisclaimer,
    isLoading: authLoading,
    isAuthenticated,
    hasAcceptedDisclaimer,
  } = useAuth();
  const [checkedItems, setCheckedItems] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [mandatoryChecked, setMandatoryChecked] = useState([false, false]);
  const [isLoading, setIsLoading] = useState(false);

  const toggleWarning = useCallback((index: number) => {
    setCheckedItems((prev) => {
      const newItems = [...prev];
      newItems[index] = !newItems[index];
      return newItems;
    });
  }, []);

  const toggleMandatory = useCallback((index: number) => {
    setMandatoryChecked((prev) => {
      const newItems = [...prev];
      newItems[index] = !newItems[index];
      return newItems;
    });
  }, []);

  const { hasCompletedAllergenSetup } = useAllergens();

  const handleAccept = useCallback(async () => {
    if (!mandatoryChecked.every(Boolean)) {
      Alert.alert(
        "Requis",
        "Veuillez accepter toutes les déclarations obligatoires pour continuer.",
      );
      return;
    }

    setIsLoading(true);
    try {
      await acceptDisclaimer();
      router.replace(hasCompletedAllergenSetup ? "/scan" : "/selectAllergies");
    } catch {
      Alert.alert("Erreur", "Impossible d'enregistrer vos préférences.");
    } finally {
      setIsLoading(false);
    }
  }, [mandatoryChecked, acceptDisclaimer, hasCompletedAllergenSetup]);

  if (authLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Redirect href={"/login" as any} />;
  }

  if (hasAcceptedDisclaimer) {
    return (
      <Redirect
        href={hasCompletedAllergenSetup ? "/scan" : "/selectAllergies"}
        as
        any
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <FileText size={40} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Avertissement médical</Text>
        <Text style={styles.subtitle}>
          Veuillez lire attentivement avant d'utiliser AllergyGuard
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Avertissements importants</Text>
          {DISCLAIMER_WARNINGS.map((warning, index) => (
            <TouchableOpacity
              key={index}
              style={styles.warningItem}
              onPress={() => toggleWarning(index)}
            >
              <View
                style={[
                  styles.checkbox,
                  checkedItems[index] && styles.checkboxChecked,
                ]}
              >
                {checkedItems[index] && (
                  <Check size={14} color={Colors.surface} />
                )}
              </View>
              <Text style={styles.warningText}>{warning}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Déclarations obligatoires</Text>

          <TouchableOpacity
            style={styles.mandatoryItem}
            onPress={() => toggleMandatory(0)}
          >
            <View
              style={[
                styles.checkbox,
                styles.mandatoryCheckbox,
                mandatoryChecked[0] && styles.checkboxChecked,
              ]}
            >
              {mandatoryChecked[0] && (
                <Check size={14} color={Colors.surface} />
              )}
            </View>
            <Text style={styles.mandatoryText}>
              Je comprends qu'AllergyGuard est un outil d'aide et ne remplace
              pas les conseils médicaux professionnels ni la lecture personnelle
              des étiquettes produits.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mandatoryItem}
            onPress={() => toggleMandatory(1)}
          >
            <View
              style={[
                styles.checkbox,
                styles.mandatoryCheckbox,
                mandatoryChecked[1] && styles.checkboxChecked,
              ]}
            >
              {mandatoryChecked[1] && (
                <Check size={14} color={Colors.surface} />
              )}
            </View>
            <Text style={styles.mandatoryText}>
              J'accepte de toujours vérifier les informations sur les produits
              et de consulter des professionnels de santé pour les
              préoccupations liées aux allergies.
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.alertBox}>
          <AlertTriangle size={24} color={Colors.danger} />
          <Text style={styles.alertText}>
            Votre sécurité est notre priorité. Vérifiez toujours les étiquettes
            et les ingrédients, même lorsque vous utilisez cette application.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.acceptButton,
            (!mandatoryChecked.every(Boolean) || isLoading) &&
              styles.acceptButtonDisabled,
          ]}
          onPress={handleAccept}
          disabled={!mandatoryChecked.every(Boolean) || isLoading}
        >
          <Text style={styles.acceptButtonText}>
            {isLoading ? "Traitement..." : "Je comprends et j'accepte"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 16,
  },
  warningItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 12,
    padding: 12,
    backgroundColor: Colors.surface,
    borderRadius: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  mandatoryCheckbox: {
    borderColor: Colors.primary,
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  mandatoryItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
    padding: 16,
    backgroundColor: `${Colors.primary}08`,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${Colors.primary}20`,
  },
  mandatoryText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
    fontWeight: "500" as const,
  },
  alertBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: `${Colors.danger}10`,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: `${Colors.danger}20`,
  },
  alertText: {
    flex: 1,
    fontSize: 14,
    color: Colors.dangerDark,
    lineHeight: 20,
    fontWeight: "500" as const,
  },
  footer: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  acceptButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  acceptButtonDisabled: {
    backgroundColor: Colors.border,
  },
  acceptButtonText: {
    color: Colors.surface,
    fontSize: 17,
    fontWeight: "600" as const,
  },
});
