/**
 * PAGE : search.tsx — Recherche de produits
 *
 * RÔLE :
 *   Chercher des produits par nom, marque ou catégorie.
 *
 * APPELS API :
 *   GET /api/products?search=...&categoryId=...&brand=...&limit=200
 *     → La recherche côté backend couvre : nom, marque ET nom de catégorie
 *
 * FILTRES DISPONIBLES (côté client après réponse API) :
 *   "Tout"      → nom OU marque OU catégorie
 *   "Nom"       → uniquement le nom du produit
 *   "Marque"    → uniquement la marque
 *   "Catégorie" → uniquement la catégorie (retourne TOUS les produits de cette catégorie)
 *
 * RELATIONS :
 *   - productService.fetchProducts()    → appel API
 *   - AllergenContext                   → pour afficher le badge de sécurité (safe/warning/danger)
 *   - Navigue vers product/[id]         → au clic sur un produit
 */
import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Search, Package, X, SlidersHorizontal } from "lucide-react-native";
import { router } from "expo-router";

import { Colors } from "@/constants/colors";
import { fetchProducts } from "@/services/productService";
import { Product } from "@/types";
import { useAllergens } from "@/context/AllergenContext";

type FilterType = "all" | "name" | "brand" | "category";

interface FilterOption {
  key: FilterType;
  label: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: "all", label: "Tout" },
  { key: "name", label: "Nom" },
  { key: "brand", label: "Marque" },
  { key: "category", label: "Catégorie" },
];

function ProductCard({
  product,
  userAllergens,
}: {
  product: Product;
  userAllergens: string[];
}) {
  const hasAllergen = product.allergens.some((allergen) =>
    userAllergens.includes(allergen),
  );

  const getSafetyColor = () => {
    if (hasAllergen) return Colors.danger;
    if (product.allergens.length === 0) return Colors.success;
    return Colors.warning;
  };

  return (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => router.push(`/product/${product.id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.productIconContainer}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.productImage}
            contentFit="cover"
          />
        ) : (
          <Package size={32} color={Colors.primary} />
        )}
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={styles.productBrand} numberOfLines={1}>
          {product.brand || "Marque inconnue"}
        </Text>
        <View style={styles.productMeta}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{product.category}</Text>
          </View>
          <View
            style={[
              styles.safetyIndicator,
              { backgroundColor: getSafetyColor() },
            ]}
          >
            <Text style={styles.safetyText}>
              {hasAllergen ? "⚠️" : product.allergens.length === 0 ? "✓" : "?"}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [showFilters, setShowFilters] = useState(false);
  const { selectedAllergenNames } = useAllergens();

  useEffect(() => {
    if (!searchQuery.trim()) {
      setProducts([]);
      setError(null);
      return;
    }

    let isMounted = true;
    const fetchProductsData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const results = await fetchProducts(searchQuery.trim());
        if (isMounted) {
          setProducts(results);
        }
      } catch (fetchError) {
        if (isMounted) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Impossible de récupérer les produits",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchProductsData();

    return () => {
      isMounted = false;
    };
  }, [searchQuery]);

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase().trim();

    return products.filter((product) => {
      switch (activeFilter) {
        case "name":
          return product.name.toLowerCase().includes(query);
        case "brand":
          return product.brand?.toLowerCase().includes(query) ?? false;
        case "category":
          return product.category.toLowerCase().includes(query);
        case "all":
        default:
          return (
            product.name.toLowerCase().includes(query) ||
            product.brand?.toLowerCase().includes(query) ||
            product.category.toLowerCase().includes(query)
          );
      }
    });
  }, [searchQuery, activeFilter, products]);

  const categories = useMemo(() => {
    const cats = new Set(products.map((p) => p.category));
    return Array.from(cats).sort();
  }, [products]);

  const clearSearch = () => {
    setSearchQuery("");
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Search size={26} color={Colors.primary} />
            <Text style={styles.title}>Rechercher</Text>
          </View>
          <Text style={styles.subtitle}>
            Trouvez des produits par nom, marque ou catégorie
          </Text>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher un produit..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={clearSearch}
                style={styles.clearButton}
              >
                <X size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterButton,
              showFilters && styles.filterButtonActive,
            ]}
            onPress={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal
              size={20}
              color={showFilters ? Colors.surface : Colors.text}
            />
          </TouchableOpacity>
        </View>

        {showFilters && (
          <View style={styles.filterContainer}>
            <Text style={styles.filterLabel}>Filtrer par:</Text>
            <View style={styles.filterOptions}>
              {FILTER_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterChip,
                    activeFilter === option.key && styles.filterChipActive,
                  ]}
                  onPress={() => setActiveFilter(option.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      activeFilter === option.key &&
                        styles.filterChipTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {searchQuery.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Search size={48} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Commencez à chercher</Text>
            <Text style={styles.emptyText}>
              Tapez le nom d'un produit, une marque ou une catégorie pour
              trouver des produits
            </Text>

            <View style={styles.categoriesSection}>
              <Text style={styles.categoriesTitle}>Catégories populaires</Text>
              <View style={styles.categoriesGrid}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={styles.categoryChip}
                    onPress={() => {
                      setSearchQuery(category);
                      setActiveFilter("category");
                    }}
                  >
                    <Text style={styles.categoryChipText}>{category}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        ) : filteredProducts.length === 0 ? (
          <View style={styles.emptyState}>
            <Package size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Aucun produit trouvé</Text>
            <Text style={styles.emptyText}>
              Essayez avec d'autres termes de recherche
            </Text>
          </View>
        ) : (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsCount}>
              {filteredProducts.length} produit
              {filteredProducts.length > 1 ? "s" : ""} trouvé
              {filteredProducts.length > 1 ? "s" : ""}
            </Text>
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <ProductCard
                  product={item}
                  userAllergens={selectedAllergenNames}
                />
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    height: 48,
  },
  productImage: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    height: "100%",
  },
  clearButton: {
    padding: 4,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  filterButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 8,
  },
  filterOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: Colors.surface,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${Colors.primary}20`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  categoriesSection: {
    width: "100%",
    marginTop: 32,
  },
  categoriesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 16,
    textAlign: "center",
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}15`,
  },
  categoryChipText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
  },
  resultsContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultsCount: {
    fontSize: 14,
    color: Colors.textMuted,
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 20,
  },
  productCard: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  productIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: `${Colors.primary}10`,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  productInfo: {
    flex: 1,
    justifyContent: "center",
  },
  productName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 2,
  },
  productBrand: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: 8,
  },
  productMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: `${Colors.primary}15`,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: "500",
  },
  safetyIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  safetyText: {
    fontSize: 14,
  },
});
