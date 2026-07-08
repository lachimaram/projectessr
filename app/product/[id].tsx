/**
 * PAGE : product/[id].tsx — Fiche détaillée d'un produit
 *
 * RÔLE :
 *   Afficher toutes les informations d'un produit et son niveau de sécurité
 *   par rapport aux allergènes sélectionnés par l'utilisateur.
 *
 * APPELS API :
 *   GET /api/products/:id              → données complètes du produit (avec allergenDetails + level)
 *   GET /api/alternatives/product/:id  → produits alternatifs sûrs recommandés
 *
 * LOGIQUE D'AFFICHAGE SELON allergenDetails.level :
 *   level = "traces"           → ⚠️ Carte JAUNE "Prudence conseillée"
 *                                   + message : "Peut contenir des traces de [nom allergène]"
 *   level = "present" / "fort" → 🔴 Carte ROUGE "Alerte allergène"
 *   aucun allergène détecté    → ✅ Carte VERTE "Sûr à consommer"
 *
 * ALTERNATIVES SÛRES :
 *   Affichées si status !== "safe" ET des alternatives existent dans la DB
 *   (liées par l'admin via admin/products.tsx)
 *
 * RELATIONS :
 *   - HistoryContext.getSafetyStatus()  → calcule le statut (safe/warning/danger)
 *   - AllergenContext.availableAllergens → couleurs des pastilles allergènes
 *   - productService                    → fetchProductById, fetchProductAlternatives
 *   - Reçu depuis scan.tsx ou search.tsx ou history.tsx
 */
import { useLocalSearchParams, router } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { Image } from "expo-image";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Package,
  Factory,
  AlertCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react-native";
import { useEffect, useState } from "react";

import { Colors } from "@/constants/colors";
import { useAllergens } from "@/context/AllergenContext";
import { useHistory } from "@/context/HistoryContext";
import { Product, SafetyStatus } from "@/types";
import {
  fetchProductAlternatives,
  fetchProductById,
} from "@/services/productService";

function getSafetyInfo(status: SafetyStatus) {
  switch (status) {
    case "safe":
      return {
        icon: <CheckCircle2 size={32} color={Colors.success} />,
        title: "Sûr à consommer",
        message: "Aucun allergène détecté dans ce produit.",
        color: Colors.success,
        bgColor: `${Colors.success}15`,
      };
    case "danger":
      return {
        icon: <AlertTriangle size={32} color={Colors.danger} />,
        title: "Alerte allergène",
        message:
          "Ce produit contient des allergènes auxquels vous êtes sensible.",
        color: Colors.danger,
        bgColor: `${Colors.danger}15`,
      };
    case "warning":
      return {
        icon: <AlertCircle size={32} color={Colors.warning} />,
        title: "Prudence conseillée",
        message: "Ce produit peut contenir des traces d'allergènes.",
        color: Colors.warning,
        bgColor: `${Colors.warning}15`,
      };
    default:
      return {
        icon: <AlertCircle size={32} color={Colors.textMuted} />,
        title: "Inconnu",
        message:
          "Impossible de déterminer les informations sur les allergènes.",
        color: Colors.textMuted,
        bgColor: `${Colors.textMuted}15`,
      };
  }
}

function AlternativeCard({
  product,
  onPress,
}: {
  product: Product;
  onPress: () => void;
}) {
  const { getSafetyStatus } = useHistory();
  const { status } = getSafetyStatus(product);
  const badgeColor = status === "safe" ? Colors.success : Colors.warning;
  const badgeText = status === "safe" ? "Sûr" : "Vérifier";

  return (
    <TouchableOpacity style={styles.alternativeCard} onPress={onPress}>
      <View style={styles.alternativeIcon}>
        {product.imageUrl ? (
          <Image
            source={product.imageUrl}
            style={styles.alternativeImage}
            contentFit="cover"
          />
        ) : (
          <Package size={28} color={badgeColor} />
        )}
      </View>
      <Text style={styles.alternativeName} numberOfLines={2}>
        {product.name}
      </Text>
      <Text style={styles.alternativeBrand} numberOfLines={1}>
        {product.brand}
      </Text>
      <View style={[styles.safeBadge, { backgroundColor: `${badgeColor}15` }]}>
        <ShieldCheck size={12} color={badgeColor} />
        <Text style={[styles.safeBadgeText, { color: badgeColor }]}>
          {badgeText}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const { getSafetyStatus } = useHistory();
  const { availableAllergens } = useAllergens();

  const [product, setProduct] = useState<Product | null>(null);
  const [alternativeProducts, setAlternativeProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    const fetchProduct = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fetchProductById(String(id));
        if (isMounted) {
          setProduct(result);
        }
      } catch (fetchError) {
        if (isMounted) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Produit introuvable",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!product) return;

    let isMounted = true;

    const fetchAlternatives = async () => {
      try {
        const list = await fetchProductAlternatives(product.id);
        if (isMounted) {
          setAlternativeProducts(list);
        }
      } catch (error) {
        if (isMounted) {
          setAlternativeProducts([]);
        }
        console.warn("Failed to load alternative products", error);
      }
    };

    void fetchAlternatives();

    return () => {
      isMounted = false;
    };
  }, [product]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Détails du produit</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Chargement du produit...</Text>
        </View>
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Détails du produit</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error ?? "Produit introuvable"}</Text>
        </View>
      </View>
    );
  }

  const { status, detectedAllergens } = getSafetyStatus(product);
  const safetyInfo = getSafetyInfo(status);
  const safeAlternatives = alternativeProducts;

  const getAllergenDetails = (allergenValue: string) => {
    const normalizedValue = allergenValue.toLowerCase();

    return availableAllergens.find(
      (allergen) =>
        allergen.id === allergenValue ||
        allergen.name.toLowerCase() === normalizedValue,
    );
  };

  const handleAlternativePress = (alternativeId: string) => {
    router.navigate(`/product/${alternativeId}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Product Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.productHeader}>
          <View style={styles.productIcon}>
            {product.imageUrl ? (
              <Image
                source={product.imageUrl}
                style={styles.productImage}
                contentFit="cover"
              />
            ) : (
              <Package size={48} color={Colors.primary} />
            )}
          </View>
          <Text style={styles.productName}>{product.name}</Text>
          {product.brand && (
            <View style={styles.badge}>
              <Factory size={14} color={Colors.primary} />
              <Text style={styles.badgeText}>{product.brand}</Text>
            </View>
          )}
          <View style={styles.barcodeContainer}>
            <Text style={styles.barcodeLabel}>Code-barres :</Text>
            <Text style={styles.barcodeValue}>{product.barcode}</Text>
          </View>
        </View>

        <View
          style={[
            styles.safetyCard,
            {
              backgroundColor: safetyInfo.bgColor,
              borderColor: safetyInfo.color,
            },
          ]}
        >
          <View style={styles.safetyIconContainer}>{safetyInfo.icon}</View>
          <View style={styles.safetyContent}>
            <Text style={[styles.safetyTitle, { color: safetyInfo.color }]}>
              {safetyInfo.title}
            </Text>
            <Text style={styles.safetyMessage}>{safetyInfo.message}</Text>
          </View>
        </View>

        {detectedAllergens.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Allergènes détectés</Text>
            {detectedAllergens.map((allergenId) => {
              const allergen = getAllergenDetails(allergenId);
              const detail = product.allergenDetails?.find(
                (d) => d.name.toLowerCase() === allergenId.toLowerCase(),
              );
              const isTraces = detail?.level === "traces";
              const allergenName = allergen?.name || allergenId;
              const itemColor = isTraces
                ? Colors.warning
                : allergen?.color || Colors.danger;
              return (
                <View key={allergenId}>
                  <View
                    style={[
                      styles.allergenItem,
                      isTraces && {
                        backgroundColor: `${Colors.warning}15`,
                        borderLeftColor: Colors.warning,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.allergenDot,
                        { backgroundColor: itemColor },
                      ]}
                    />
                    <Text style={[styles.allergenName, { color: itemColor }]}>
                      {allergenName}
                    </Text>
                  </View>
                  {isTraces && (
                    <View style={styles.tracesWarning}>
                      <Text style={styles.tracesWarningText}>
                        ⚠️ Ce produit peut contenir des traces de {allergenName}
                        . Consommez avec prudence.
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tous les ingrédients</Text>
          <View style={styles.ingredientsContainer}>
            {product.ingredients.map((ingredient, index) => (
              <View key={index} style={styles.ingredientTag}>
                <Text style={styles.ingredientText}>{ingredient}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations produit</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Catégorie</Text>
            <Text style={styles.infoValue}>{product.category}</Text>
          </View>
        </View>

        {safeAlternatives.length > 0 && status !== "safe" && (
          <View style={styles.section}>
            <View style={styles.alternativesHeader}>
              <Sparkles size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Alternatives recommandées</Text>
            </View>
            <Text style={styles.alternativesSubtitle}>
              Appuyez sur une alternative pour voir ses détails
            </Text>
            <FlatList
              data={safeAlternatives}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.alternativesList}
              renderItem={({ item }) => (
                <AlternativeCard
                  product={item}
                  onPress={() => handleAlternativePress(item.id)}
                />
              )}
            />
          </View>
        )}

        {safeAlternatives.length === 0 && status !== "safe" && (
          <View style={styles.section}>
            <View style={styles.alternativesHeader}>
              <Sparkles size={20} color={Colors.textMuted} />
              <Text style={styles.sectionTitle}>Alternatives recommandées</Text>
            </View>
            <View style={styles.noAlternativesCard}>
              <Text style={styles.noAlternativesText}>
                Aucune alternative recommandée n'est enregistrée pour ce
                produit.
              </Text>
            </View>
          </View>
        )}

        {status === "danger" && (
          <View style={styles.recommendationCard}>
            <AlertTriangle size={24} color={Colors.danger} />
            <Text style={styles.recommendationText}>
              Nous vous recommandons d'éviter ce produit en raison des
              allergènes détectés. Consultez l'onglet Allergènes pour revoir vos
              préférences.
            </Text>
          </View>
        )}

        {status === "warning" && (
          <View
            style={[
              styles.recommendationCard,
              {
                backgroundColor: `${Colors.warning}10`,
                borderColor: `${Colors.warning}20`,
              },
            ]}
          >
            <AlertCircle size={24} color={Colors.warning} />
            <Text style={[styles.recommendationText, { color: Colors.text }]}>
              Ce produit peut contenir des traces d'allergènes. Veuillez lire
              attentivement l'étiquette avant de consommer.
            </Text>
          </View>
        )}

        {status === "safe" && (
          <View
            style={[
              styles.recommendationCard,
              {
                backgroundColor: `${Colors.success}10`,
                borderColor: `${Colors.success}20`,
              },
            ]}
          >
            <CheckCircle2 size={24} color={Colors.success} />
            <Text style={[styles.recommendationText, { color: Colors.text }]}>
              Excellent choix ! Ce produit est sûr pour vous en fonction de vos
              préférences d'allergènes.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textMuted,
  },
  productHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  productIcon: {
    width: "100%",
    height: 240,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    overflow: "hidden",
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  productName: {
    fontSize: 24,
    fontWeight: "bold" as const,
    color: Colors.text,
    textAlign: "center",
    marginBottom: 12,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.primary}15`,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: Colors.primary,
  },
  barcodeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 8,
  },
  barcodeLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  barcodeValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.text,
    fontFamily: "monospace",
  },
  safetyCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  safetyIconContainer: {
    marginRight: 16,
  },
  safetyContent: {
    flex: 1,
  },
  safetyTitle: {
    fontSize: 18,
    fontWeight: "bold" as const,
    marginBottom: 4,
  },
  safetyMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 12,
  },
  allergenItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.danger}10`,
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
  },
  allergenDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  allergenName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.danger,
  },
  ingredientsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  ingredientTag: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ingredientText: {
    fontSize: 14,
    color: Colors.text,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  recommendationCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: `${Colors.danger}10`,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: `${Colors.danger}20`,
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  alternativesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  alternativesSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  alternativesList: {
    gap: 12,
    paddingRight: 20,
  },
  alternativeCard: {
    width: 165,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  alternativeIcon: {
    width: 88,
    height: 88,
    borderRadius: 14,
    backgroundColor: `${Colors.success}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    overflow: "hidden",
  },
  alternativeImage: {
    width: "100%",
    height: "100%",
  },
  alternativeName: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.text,
    textAlign: "center",
    marginBottom: 4,
  },
  alternativeBrand: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 8,
  },
  safeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: `${Colors.success}15`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  safeBadgeText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: Colors.success,
  },
  noAlternativesCard: {
    backgroundColor: Colors.surface,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: "dashed" as const,
  },
  noAlternativesText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  tracesWarning: {
    backgroundColor: `${Colors.warning}15`,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  tracesWarningText: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 20,
  },
});
