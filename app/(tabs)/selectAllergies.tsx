/**
 * PAGE : selectAllergies.tsx — Mes allergènes
 *
 * RÔLE :
 *   Permettre à l'utilisateur de sélectionner/désélectionner ses allergènes.
 *   Ces choix sont persistés et utilisés dans toute l'application.
 *
 * APPELS API :
 *   GET    /api/allergens              → liste tous les allergènes disponibles
 *   POST   /api/users/me/allergens     → ajouter un allergène au profil
 *   DELETE /api/users/me/allergens/:id → retirer un allergène du profil
 *
 * IMPACT SUR LES AUTRES PAGES :
 *   Ces sélections influencent le badge de sécurité affiché dans :
 *   - scan.tsx         → alerte immédiate après scan
 *   - search.tsx       → badge safe/warning/danger sur chaque produit
 *   - history.tsx      → statut recalculé à chaque ouverture
 *   - product/[id].tsx → carte de sécurité et liste des allergènes détectés
 *
 * RELATIONS :
 *   - AllergenContext.toggleAllergen() → ajoute/retire + synchro backend
 *   - AllergenContext.availableAllergens → liste complète chargée depuis l'API
 */
import {
  Alert,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
} from "react-native";
import { Shield, AlertTriangle, Info } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAllergens } from "@/context/AllergenContext";
import { Allergen } from "@/types";

const SEVERITY_OPTIONS: { value: string; label: string; color: string }[] = [
  { value: "intolerance", label: "Intolérance", color: Colors.warning },
  { value: "allergie_severe", label: "Allergie sévère", color: Colors.danger },
];

interface AllergenItemProps {
  allergen: Allergen;
  isSelected: boolean;
  currentSeverity: string;
  onToggle: () => void;
  onChangeSeverity: (severity: string) => void;
}

function AllergenItem({
  allergen,
  isSelected,
  currentSeverity,
  onToggle,
  onChangeSeverity,
}: AllergenItemProps) {
  return (
    <View
      style={[
        styles.allergenCard,
        isSelected && {
          backgroundColor: `${allergen.color}12`,
          borderColor: allergen.color,
          borderWidth: 2,
          shadowColor: allergen.color,
          shadowOpacity: 0.3,
        },
      ]}
    >
      <View style={styles.allergenRow}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isSelected
                ? allergen.color
                : `${allergen.color}15`,
            },
          ]}
        >
          <Shield
            size={28}
            color={isSelected ? Colors.surface : allergen.color}
          />
        </View>

        <View style={styles.content}>
          <Text
            style={[
              styles.name,
              isSelected && { color: allergen.color, fontWeight: "bold" },
            ]}
          >
            {allergen.name}
          </Text>
          <Text style={styles.description} numberOfLines={2}>
            {allergen.description}
          </Text>
        </View>

        <View style={styles.switchContainer}>
          <View
            style={[
              styles.activeBadge,
              {
                backgroundColor: isSelected ? allergen.color : "transparent",
                borderColor: allergen.color,
                borderWidth: 1,
              },
            ]}
          >
            {isSelected && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Switch
            value={isSelected}
            onValueChange={onToggle}
            trackColor={{ false: Colors.border, true: `${allergen.color}50` }}
            thumbColor={isSelected ? allergen.color : Colors.surface}
            ios_backgroundColor={Colors.border}
          />
        </View>
      </View>

      {isSelected && (
        <View style={styles.severityRow}>
          <Text style={[styles.severityLabel, { color: allergen.color }]}>
            Sévérité :
          </Text>
          <View style={styles.severityButtons}>
            {SEVERITY_OPTIONS.map((opt) => {
              const active = currentSeverity === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => void onChangeSeverity(opt.value)}
                  style={[
                    styles.severityBtn,
                    {
                      backgroundColor: active ? opt.color : `${opt.color}15`,
                      borderColor: opt.color,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.severityBtnText,
                      { color: active ? Colors.surface : opt.color },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

export default function AllergensScreen() {
  const {
    selectedAllergens,
    availableAllergens,
    selectedSeverities,
    isLoading,
    applyAllergenChanges,
    hasCompletedAllergenSetup,
  } = useAllergens();
  const [pendingSelected, setPendingSelected] =
    useState<string[]>(selectedAllergens);
  const [pendingSeverities, setPendingSeverities] =
    useState<Record<string, string>>(selectedSeverities);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [canConfirm, setCanConfirm] = useState(false);

  useEffect(() => {
    setPendingSelected(selectedAllergens);
    setPendingSeverities(selectedSeverities);
  }, [selectedAllergens, selectedSeverities]);

  useEffect(() => {
    const selectedSet = new Set(selectedAllergens);
    const pendingSet = new Set(pendingSelected);
    const selectionChanged =
      selectedAllergens.length !== pendingSelected.length ||
      selectedAllergens.some((id) => !pendingSet.has(id)) ||
      pendingSelected.some((id) => !selectedSet.has(id));
    const severityChanged = pendingSelected.some(
      (id) =>
        selectedSet.has(id) && pendingSeverities[id] !== selectedSeverities[id],
    );
    const dirty = selectionChanged || severityChanged;
    setIsDirty(dirty);
    setCanConfirm(dirty || !hasCompletedAllergenSetup);
  }, [
    selectedAllergens,
    pendingSelected,
    pendingSeverities,
    selectedSeverities,
    hasCompletedAllergenSetup,
  ]);

  const togglePendingAllergen = useCallback(
    (allergenId: string, severity: string = "intolerance") => {
      setPendingSelected((prevSelected) => {
        const alreadySelected = prevSelected.includes(allergenId);
        setPendingSeverities((prevSeverities) => {
          const next = { ...prevSeverities };
          if (alreadySelected) {
            delete next[allergenId];
          } else {
            next[allergenId] = severity;
          }
          return next;
        });
        return alreadySelected
          ? prevSelected.filter((id) => id !== allergenId)
          : [...prevSelected, allergenId];
      });
    },
    [],
  );

  const changePendingSeverity = useCallback(
    (allergenId: string, severity: string) => {
      setPendingSeverities((prev) => ({ ...prev, [allergenId]: severity }));
    },
    [],
  );

  const handleConfirm = useCallback(async () => {
    setIsSaving(true);
    try {
      await applyAllergenChanges(pendingSelected, pendingSeverities);
      Alert.alert("Confirmé", "Vos allergènes ont été mis à jour.");
      router.replace("/scan");
    } catch (error) {
      Alert.alert(
        "Erreur",
        "Impossible de mettre à jour vos allergènes. Veuillez réessayer.",
      );
    } finally {
      setIsSaving(false);
    }
  }, [applyAllergenChanges, pendingSelected, pendingSeverities]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Chargement des allergènes...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Shield size={28} color={Colors.primary} />
          <Text style={styles.title}>Mes allergènes</Text>
        </View>
        <Text style={styles.subtitle}>
          Activez les allergènes à surveiller dans les produits scannés
        </Text>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{pendingSelected.length}</Text>
          <Text style={styles.statLabel}>Actifs</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{availableAllergens.length}</Text>
          <Text style={styles.statLabel}>Disponibles</Text>
        </View>
      </View>

      {pendingSelected.length === 0 && (
        <View style={styles.warningBanner}>
          <AlertTriangle size={20} color={Colors.warning} />
          <Text style={styles.warningText}>
            Aucun allergène sélectionné. Activez-en au moins un pour les alertes
            de sécurité.
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>Allergènes courants</Text>

        {availableAllergens.map((allergen) => {
          const isSelected = pendingSelected.includes(allergen.id);
          const currentSeverity =
            pendingSeverities[allergen.id] ?? "intolerance";
          return (
            <AllergenItem
              key={allergen.id}
              allergen={allergen}
              isSelected={isSelected}
              currentSeverity={currentSeverity}
              onToggle={() =>
                togglePendingAllergen(allergen.id, currentSeverity)
              }
              onChangeSeverity={(severity) =>
                changePendingSeverity(allergen.id, severity)
              }
            />
          );
        })}

        <View style={styles.infoCard}>
          <Info size={20} color={Colors.info} />
          <Text style={styles.infoText}>
            Ce sont les 6 principaux allergènes de l'UE. D'autres allergènes
            seront ajoutés dans les prochaines mises à jour.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.confirmBar}>
        <TouchableOpacity
          disabled={!canConfirm || isSaving}
          style={[
            styles.confirmButton,
            (!canConfirm || isSaving) && styles.confirmButtonDisabled,
          ]}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmButtonText}>
            {isSaving ? "Enregistrement…" : "Confirmer mes allergènes"}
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  statsCard: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 32,
    fontWeight: "bold" as const,
    color: Colors.primary,
  },
  statLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.warning}15`,
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: Colors.warningDark,
    fontWeight: "500" as const,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.textMuted,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  allergenCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  allergenRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  severityRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  severityLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
  },
  severityButtons: {
    flexDirection: "row",
    gap: 8,
    flex: 1,
  },
  severityBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: "center",
  },
  severityBtnText: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: "600" as const,
    color: Colors.text,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: `${Colors.info}10`,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  switchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  activeBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  checkmark: {
    fontSize: 16,
    fontWeight: "bold" as const,
    color: Colors.surface,
  },
  confirmBar: {
    padding: 20,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  confirmButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonDisabled: {
    backgroundColor: `${Colors.primary}60`,
  },
  confirmButtonText: {
    color: Colors.surface,
    fontWeight: "700" as const,
    fontSize: 15,
  },
});
