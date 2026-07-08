/**
 * PAGE ADMIN : admin/products.tsx — Gestion des produits
 *
 * RÔLE :
 *   CRUD complet sur les produits de la base de données.
 *   Assigner des allergènes avec leur niveau. Lier des alternatives sûres.
 *
 * APPELS API :
 *   GET    /api/products                          → liste tous les produits
 *   GET    /api/categories                        → catégories pour le picker
 *   GET    /api/allergens                         → allergènes pour le picker
 *   POST   /api/products                          → créer un produit (+ image)
 *   PUT    /api/products/:id                      → modifier un produit
 *   DELETE /api/products/:id                      → supprimer un produit
 *   POST   /api/products/:id/allergens            → assigner allergène + level (traces/present/fort)
 *   DELETE /api/products/:id/allergens/:allergenId → retirer un allergène
 *   GET    /api/alternatives/admin/product/:id    → alternatives existantes
 *   POST   /api/alternatives                      → lier un produit alternatif sûr
 *   DELETE /api/alternatives/:id                  → supprimer une alternative
 *
 * NIVEAUX D'ALLERGÈNE (level) :
 *   "traces"  → ⚠️ Avertissement jaune dans product/[id].tsx
 *   "present" → 🔴 Alerte rouge dans product/[id].tsx
 *   "fort"    → 🔴 Alerte rouge (forte présence)
 *
 * RELATIONS :
 *   - adminService              → gère tous les appels API admin
 *   - product/[id].tsx          → affiche les données créées ici
 *   - scan.tsx                  → scanne les produits créés ici
 *   - admin/submissions.tsx     → les soumissions approuvées créent des produits ici
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Redirect } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import {
  AdminAllergen,
  AdminAlternativeLink,
  AdminCategory,
  AdminProduct,
  assignProductAllergen,
  deleteAdminAlternative,
  deleteAdminProduct,
  fetchAdminAllergens,
  fetchAdminAlternativeLinks,
  fetchAdminCategories,
  fetchAdminProducts,
  linkProductAlternative,
  removeProductAllergen,
  saveAdminProduct,
  setAdminProductActive,
} from "@/services/adminService";

export default function AdminProducts() {
  const { user } = useAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [availableAllergens, setAvailableAllergens] = useState<AdminAllergen[]>(
    [],
  );
  const [currentAlternatives, setCurrentAlternatives] = useState<
    AdminAlternativeLink[]
  >([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [barcode, setBarcode] = useState("");
  const [brand, setBrand] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedAllergenId, setSelectedAllergenId] = useState("");
  const [allergenLevel, setAllergenLevel] = useState("present");
  const [safeAlternativeId, setSafeAlternativeId] = useState("");
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [selectedParentCategory, setSelectedParentCategory] =
    useState<AdminCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllergenPicker, setShowAllergenPicker] = useState(false);
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const flattenedCategories = useMemo(() => {
    return categories.flatMap((category) => [
      { id: category.id, name: category.name },
      ...(category.children ?? []).map((child) => ({
        id: child.id,
        name: `${category.name} > ${child.name}`,
      })),
    ]);
  }, [categories]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === editingId) ?? null,
    [editingId, products],
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return null;
    }

    return products.filter((product) => {
      const productName = product.name?.toLowerCase() ?? "";
      const productBrand = product.brand?.toLowerCase() ?? "";
      const categoryName = product.category?.name?.toLowerCase() ?? "";

      return (
        productName.includes(query) ||
        productBrand.includes(query) ||
        categoryName.includes(query)
      );
    });
  }, [products, searchQuery]);

  const loadData = useCallback(async () => {
    const [productRows, categoryRows, allergenRows] = await Promise.all([
      fetchAdminProducts(),
      fetchAdminCategories(),
      fetchAdminAllergens(),
    ]);
    setProducts(productRows);
    setCategories(categoryRows);
    setAvailableAllergens(allergenRows);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!editingId) {
      setCurrentAlternatives([]);
      return;
    }

    const loadAlternatives = async () => {
      try {
        setCurrentAlternatives(await fetchAdminAlternativeLinks(editingId));
      } catch (error) {
        console.warn("Unable to load alternatives", error);
        setCurrentAlternatives([]);
      }
    };

    void loadAlternatives();
  }, [editingId]);

  if (!user || user.role !== "admin") {
    return <Redirect href="/login" />;
  }

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setBarcode("");
    setBrand("");
    setIngredients("");
    setCategoryId("");
    setImageUrl("");
    setSelectedAllergenId("");
    setAllergenLevel("present");
    setSafeAlternativeId("");
    setCurrentAlternatives([]);
  };

  const handleSave = async () => {
    if (!name.trim() || !barcode.trim() || !categoryId.trim()) {
      Alert.alert(
        "Données manquantes",
        "Le nom, le code-barres et l'ID de catégorie sont requis.",
      );
      return;
    }

    const isNew = !editingId;
    const saved = await saveAdminProduct(
      {
        name: name.trim(),
        barcode: barcode.trim(),
        brand: brand.trim(),
        ingredients: ingredients.trim(),
        categoryId: Number(categoryId),
        imageUrl: imageUrl || selectedProduct?.imageUrl || undefined,
      },
      editingId ?? undefined,
    );

    await loadData();

    if (isNew) {
      // Auto-select the newly created product so the admin can manage or delete it
      setEditingId(saved.id);
      setName(saved.name);
      setBarcode(saved.barcode);
      setBrand(saved.brand ?? "");
      setIngredients(saved.ingredients ?? "");
      setCategoryId(String(saved.categoryId));
      setImageUrl(saved.imageUrl ?? "");
      Alert.alert(
        "Produit créé",
        "Le produit a été ajouté. Vous pouvez maintenant le gérer ou le supprimer.",
      );
    } else {
      Alert.alert("Succès", "Produit mis à jour");
    }
  };

  const handleEdit = (product: AdminProduct) => {
    setEditingId(product.id);
    setName(product.name);
    setBarcode(product.barcode);
    setBrand(product.brand ?? "");
    setIngredients(product.ingredients ?? "");
    setCategoryId(String(product.categoryId));
    setImageUrl(product.imageUrl ?? "");
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission nécessaire",
        "Veuillez autoriser l'accès à la galerie.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setImageUrl(result.assets[0].uri);
    }
  };

  const handleDelete = (productId: number) => {
    Alert.alert("Supprimer le produit", "Voulez-vous supprimer ce produit ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => {
          await deleteAdminProduct(productId);
          await loadData();
          if (editingId === productId) {
            resetForm();
          }
        },
      },
    ]);
  };

  const handleToggleActive = (product: AdminProduct) => {
    const nextActive = !product.isActive;
    const actionLabel = nextActive ? "réactiver" : "désactiver";

    Alert.alert(
      nextActive ? "Réactiver le produit" : "Désactiver le produit",
      `Voulez-vous ${actionLabel} ce produit ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: nextActive ? "Réactiver" : "Désactiver",
          style: nextActive ? "default" : "destructive",
          onPress: async () => {
            await setAdminProductActive(product.id, nextActive);
            await loadData();
            if (editingId === product.id && !nextActive) {
              resetForm();
            }
            Alert.alert(
              "Succès",
              nextActive
                ? "Produit réactivé avec succès."
                : "Produit désactivé avec succès.",
            );
          },
        },
      ],
    );
  };

  const handleAddAllergen = async () => {
    if (!editingId || !selectedAllergenId) {
      Alert.alert(
        "Sélectionnez un produit",
        "Choisissez d'abord un produit et un allergène.",
      );
      return;
    }

    await assignProductAllergen(
      editingId,
      Number(selectedAllergenId),
      allergenLevel,
    );
    setSelectedAllergenId("");
    setAllergenLevel("present");
    await loadData();
  };

  const handleRemoveAllergen = async (allergenId: number) => {
    if (!editingId) {
      return;
    }

    await removeProductAllergen(editingId, allergenId);
    await loadData();
  };

  const handleLinkAlternative = async () => {
    if (!editingId || !safeAlternativeId.trim()) {
      Alert.alert(
        "Données manquantes",
        "Sélectionnez un produit et entrez un ID de produit sûr.",
      );
      return;
    }

    if (Number(safeAlternativeId) === editingId) {
      Alert.alert(
        "Alternative invalide",
        "Le produit sûr doit être différent.",
      );
      return;
    }

    await linkProductAlternative(editingId, Number(safeAlternativeId));
    setSafeAlternativeId("");
    setCurrentAlternatives(await fetchAdminAlternativeLinks(editingId));
    Alert.alert("Succès", "Alternative sûre liée avec succès.");
  };

  const handleRemoveAlternative = async (alternativeId: number) => {
    if (!editingId) {
      return;
    }

    await deleteAdminAlternative(alternativeId);
    setCurrentAlternatives(await fetchAdminAlternativeLinks(editingId));
    Alert.alert("Succès", "Alternative supprimée avec succès.");
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>Produits Admin</Text>
          <Text style={styles.subtitle}>
            Définissez les détails, allergènes et alternatives sûres depuis le
            backend.
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId
            ? `Modifier le produit #${editingId}`
            : "Ajouter un produit"}
        </Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Nom du produit"
        />
        <TextInput
          style={styles.input}
          value={barcode}
          onChangeText={setBarcode}
          placeholder="Code-barres"
        />
        <TextInput
          style={styles.input}
          value={brand}
          onChangeText={setBrand}
          placeholder="Marque"
        />
        <TextInput
          style={styles.input}
          value={ingredients}
          onChangeText={setIngredients}
          placeholder="Ingrédients séparés par des virgules"
        />
        {/* Category picker */}
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => {
            setSelectedParentCategory(null);
            setShowCategoryPicker(true);
          }}
        >
          <Text
            style={
              categoryId
                ? styles.pickerButtonText
                : styles.pickerButtonPlaceholder
            }
          >
            {categoryId
              ? (flattenedCategories.find((c) => c.id === Number(categoryId))
                  ?.name ?? `Catégorie #${categoryId}`)
              : "Sélectionner une catégorie"}
          </Text>
          <Text style={styles.pickerArrow}>▼</Text>
        </TouchableOpacity>
        <Modal visible={showCategoryPicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              {selectedParentCategory === null ? (
                // Step 1: show parent categories
                <>
                  <Text style={styles.modalTitle}>Catégorie parente</Text>
                  <FlatList
                    data={categories}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={styles.modalItem}
                        onPress={() => {
                          if (!item.children || item.children.length === 0) {
                            // No children — select parent directly
                            setCategoryId(String(item.id));
                            setShowCategoryPicker(false);
                          } else {
                            setSelectedParentCategory(item);
                          }
                        }}
                      >
                        <Text style={styles.modalItemText}>{item.name}</Text>
                        {item.children && item.children.length > 0 && (
                          <Text style={styles.pickerArrow}>›</Text>
                        )}
                      </TouchableOpacity>
                    )}
                  />
                  <TouchableOpacity
                    style={styles.modalCancel}
                    onPress={() => setShowCategoryPicker(false)}
                  >
                    <Text style={styles.modalCancelText}>Annuler</Text>
                  </TouchableOpacity>
                </>
              ) : (
                // Step 2: show children of selected parent
                <>
                  <View style={styles.modalTitleRow}>
                    <TouchableOpacity
                      onPress={() => setSelectedParentCategory(null)}
                    >
                      <Text style={styles.modalBackButton}>‹ Retour</Text>
                    </TouchableOpacity>
                    <Text style={styles.modalTitle}>
                      {selectedParentCategory.name}
                    </Text>
                  </View>
                  <FlatList
                    data={selectedParentCategory.children ?? []}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.modalItem,
                          Number(categoryId) === item.id &&
                            styles.modalItemActive,
                        ]}
                        onPress={() => {
                          setCategoryId(String(item.id));
                          setSelectedParentCategory(null);
                          setShowCategoryPicker(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.modalItemText,
                            Number(categoryId) === item.id &&
                              styles.modalItemTextActive,
                          ]}
                        >
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                  <TouchableOpacity
                    style={styles.modalCancel}
                    onPress={() => {
                      setSelectedParentCategory(null);
                      setShowCategoryPicker(false);
                    }}
                  >
                    <Text style={styles.modalCancelText}>Annuler</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </Modal>
        <TouchableOpacity
          style={styles.imagePickerButton}
          onPress={() => void handlePickImage()}
        >
          <Text style={styles.imagePickerButtonText}>
            {imageUrl
              ? "Modifier la photo du produit"
              : "Ajouter une photo du produit"}
          </Text>
        </TouchableOpacity>
        {imageUrl ? (
          <Image
            source={imageUrl}
            style={styles.productPreviewImage}
            contentFit="cover"
          />
        ) : null}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => void handleSave()}
        >
          <Text style={styles.primaryButtonText}>
            {editingId ? "Mettre à jour" : "Créer le produit"}
          </Text>
        </TouchableOpacity>
        {editingId && (
          <TouchableOpacity style={styles.secondaryButton} onPress={resetForm}>
            <Text style={styles.secondaryButtonText}>Annuler</Text>
          </TouchableOpacity>
        )}
      </View>

      {selectedProduct && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Configuration sécurité pour {selectedProduct.name}
          </Text>
          <Text style={styles.helperText}>
            Ajoutez les allergènes contenus dans ce produit. S'il est dangereux,
            liez un produit plus sûr et l'appli le proposera automatiquement aux
            utilisateurs.
          </Text>

          <Text style={styles.sectionLabel}>Allergènes actuels</Text>
          <Text style={styles.helperText}>
            Sélectionnez un allergène pour modifier son niveau ou le supprimer.
          </Text>
          <View style={styles.chipWrap}>
            {selectedProduct.allergens?.length ? (
              selectedProduct.allergens.map((item) => (
                <View
                  key={`${item.allergenId}-${item.level}`}
                  style={styles.managementChip}
                >
                  <TouchableOpacity
                    style={styles.managementChipMain}
                    onPress={() => {
                      setSelectedAllergenId(String(item.allergenId));
                      setAllergenLevel(item.level);
                    }}
                  >
                    <Text style={styles.chipText}>
                      {item.allergen.name} ({item.level})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.managementChipRemove}
                    onPress={() => void handleRemoveAllergen(item.allergenId)}
                  >
                    <Text style={styles.managementChipRemoveText}>Retirer</Text>
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>Aucun allergène assigné.</Text>
            )}
          </View>

          {/* Allergen picker */}
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowAllergenPicker(true)}
          >
            <Text
              style={
                selectedAllergenId
                  ? styles.pickerButtonText
                  : styles.pickerButtonPlaceholder
              }
            >
              {selectedAllergenId
                ? (availableAllergens.find(
                    (a) => a.id === Number(selectedAllergenId),
                  )?.name ?? `Allergène #${selectedAllergenId}`)
                : "Sélectionner un allergène"}
            </Text>
            <Text style={styles.pickerArrow}>▼</Text>
          </TouchableOpacity>
          <Modal visible={showAllergenPicker} transparent animationType="slide">
            <View style={styles.modalOverlay}>
              <View style={styles.modalSheet}>
                <Text style={styles.modalTitle}>Allergène</Text>
                <FlatList
                  data={availableAllergens}
                  keyExtractor={(item) => String(item.id)}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.modalItem,
                        Number(selectedAllergenId) === item.id &&
                          styles.modalItemActive,
                      ]}
                      onPress={() => {
                        setSelectedAllergenId(String(item.id));
                        setShowAllergenPicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.modalItemText,
                          Number(selectedAllergenId) === item.id &&
                            styles.modalItemTextActive,
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => setShowAllergenPicker(false)}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
          {/* Level picker */}
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowLevelPicker(true)}
          >
            <Text style={styles.pickerButtonText}>{allergenLevel}</Text>
            <Text style={styles.pickerArrow}>▼</Text>
          </TouchableOpacity>
          <Modal visible={showLevelPicker} transparent animationType="slide">
            <View style={styles.modalOverlay}>
              <View style={styles.modalSheet}>
                <Text style={styles.modalTitle}>Niveau</Text>
                {["traces", "present", "fort"].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.modalItem,
                      allergenLevel === level && styles.modalItemActive,
                    ]}
                    onPress={() => {
                      setAllergenLevel(level);
                      setShowLevelPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalItemText,
                        allergenLevel === level && styles.modalItemTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => setShowLevelPicker(false)}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
          <TouchableOpacity
            style={styles.smallPrimaryButton}
            onPress={() => void handleAddAllergen()}
          >
            <Text style={styles.primaryButtonText}>Ajouter / Modifier</Text>
          </TouchableOpacity>

          <Text style={[styles.sectionLabel, styles.topSpace]}>
            Alternatives sûres à proposer
          </Text>
          <Text style={styles.helperText}>
            Supprimez une alternative existante ou liez un produit sûr.
          </Text>
          <View style={styles.chipWrap}>
            {currentAlternatives.length ? (
              currentAlternatives.map((item) => (
                <View key={item.id} style={styles.managementChip}>
                  <View style={styles.managementChipMain}>
                    <Text style={styles.chipText}>
                      {item.safeProduct.name} #{item.safeProduct.id}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.managementChipRemove}
                    onPress={() => void handleRemoveAlternative(item.id)}
                  >
                    <Text style={styles.managementChipRemoveText}>Retirer</Text>
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>Aucune alternative liée.</Text>
            )}
          </View>

          <TextInput
            style={styles.input}
            value={safeAlternativeId}
            onChangeText={setSafeAlternativeId}
            placeholder="ID du produit alternatif sûr"
            keyboardType="numeric"
          />
          <TouchableOpacity
            style={styles.smallPrimaryButton}
            onPress={() => void handleLinkAlternative()}
          >
            <Text style={styles.primaryButtonText}>
              Lier une alternative sûre
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Produits existants</Text>
        <TextInput
          style={styles.input}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Rechercher par nom, marque ou catégorie"
          placeholderTextColor={Colors.textMuted}
        />
        {filteredProducts === null ? (
          <Text style={styles.emptyText}>
            Tapez pour rechercher un produit.
          </Text>
        ) : filteredProducts.length === 0 ? (
          <Text style={styles.emptyText}>Aucun produit trouvé.</Text>
        ) : null}
        {(filteredProducts ?? []).map((product) => (
          <View key={product.id} style={styles.listItem}>
            <View style={styles.listContent}>
              <Text style={styles.listTitle}>{product.name}</Text>
              <Text style={styles.listSubtitle}>
                ID {product.id} • {product.brand || "Sans marque"} •{" "}
                {product.category?.name || "Catégorie inconnue"}
              </Text>
              <Text
                style={
                  product.isActive ? styles.statusActive : styles.statusInactive
                }
              >
                {product.isActive ? "Actif" : "Désactivé"}
              </Text>
              {product.imageUrl ? (
                <Image
                  source={{ uri: product.imageUrl }}
                  style={styles.listProductImage}
                  contentFit="cover"
                />
              ) : null}
              <Text style={styles.allergenPreview}>
                Allergies:{" "}
                {product.allergens?.length
                  ? product.allergens
                      .map((item) => `${item.allergen.name} (${item.level})`)
                      .join(", ")
                  : "Aucun"}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.smallButton}
              onPress={() => handleEdit(product)}
            >
              <Text style={styles.smallButtonText}>Gérer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.smallButton,
                product.isActive
                  ? styles.deactivateButton
                  : styles.reactivateButton,
              ]}
              onPress={() => handleToggleActive(product)}
            >
              <Text
                style={[
                  styles.smallButtonText,
                  product.isActive
                    ? styles.deactivateButtonText
                    : styles.reactivateButtonText,
                ]}
              >
                {product.isActive ? "Désactiver" : "Réactiver"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.smallButton, styles.deleteButton]}
              onPress={() => handleDelete(product.id)}
            >
              <Text style={styles.smallButtonText}>Supprimer</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  headerTextWrap: { flex: 1 },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: { fontSize: 15, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  topSpace: {
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    color: Colors.text,
  },
  imagePickerButton: {
    backgroundColor: `${Colors.primary}12`,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  imagePickerButtonText: {
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  productPreviewImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: Colors.border,
  },
  helperText: { color: Colors.textSecondary, fontSize: 12, marginBottom: 12 },
  emptyText: { color: Colors.textSecondary, fontSize: 13, marginBottom: 8 },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    backgroundColor: `${Colors.primary}12`,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  managementChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.primary}10`,
    borderRadius: 999,
    overflow: "hidden",
  },
  managementChipMain: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  managementChipRemove: {
    backgroundColor: `${Colors.danger}14`,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  managementChipRemoveText: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: "700" as const,
  },
  chipText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "600" as const,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  smallPrimaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  primaryButtonText: { color: Colors.surface, fontWeight: "700" as const },
  secondaryButton: {
    backgroundColor: `${Colors.primary}12`,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  secondaryButtonText: { color: Colors.primary, fontWeight: "600" as const },
  listItem: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  listContent: { flex: 1 },
  listTitle: { fontSize: 15, fontWeight: "600" as const, color: Colors.text },
  listSubtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  statusActive: {
    fontSize: 12,
    color: Colors.success,
    marginTop: 6,
    fontWeight: "700" as const,
  },
  statusInactive: {
    fontSize: 12,
    color: Colors.danger,
    marginTop: 6,
    fontWeight: "700" as const,
  },
  allergenPreview: { fontSize: 12, color: Colors.textSecondary, marginTop: 6 },
  pickerButton: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    backgroundColor: Colors.surface,
  },
  pickerButtonText: { color: Colors.text, fontSize: 15 },
  pickerButtonPlaceholder: { color: Colors.textMuted ?? "#aaa", fontSize: 15 },
  pickerArrow: { color: Colors.textSecondary, fontSize: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end" as const,
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 32,
    maxHeight: "60%" as unknown as number,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.text,
    paddingVertical: 16,
    textAlign: "center" as const,
    flex: 1,
  },
  modalTitleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingTop: 8,
  },
  modalBackButton: {
    fontSize: 15,
    color: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontWeight: "600" as const,
  },
  modalItem: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
  },
  modalItemActive: { backgroundColor: `${Colors.primary}15` },
  modalItemText: { fontSize: 15, color: Colors.text },
  modalItemTextActive: { color: Colors.primary, fontWeight: "600" as const },
  modalCancel: {
    marginTop: 12,
    padding: 14,
    alignItems: "center" as const,
    backgroundColor: `${Colors.danger}10`,
    borderRadius: 12,
  },
  modalCancelText: { color: Colors.danger, fontWeight: "700" as const },
  listProductImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginTop: 8,
    backgroundColor: Colors.border,
  },
  smallButton: {
    backgroundColor: `${Colors.primary}10`,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  deleteButton: { backgroundColor: `${Colors.danger}12` },
  smallButtonText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "600" as const,
  },
  addCategoryButton: {
    deactivateButton: { backgroundColor: `${Colors.warning}18` },
    reactivateButton: { backgroundColor: `${Colors.success}18` },
    backgroundColor: `${Colors.primary}10`,
    borderRadius: 10,
    padding: 12,
    alignItems: "center" as const,
    marginTop: 8,
    marginBottom: 4,
    deactivateButtonText: { color: Colors.warningDark },
    reactivateButtonText: { color: Colors.success },
  },
  addCategoryButtonText: {
    color: Colors.primary,
    fontWeight: "700" as const,
    fontSize: 14,
  },
});
