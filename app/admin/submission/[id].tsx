import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  CheckCircle,
  ChevronDown,
  Package,
  XCircle,
} from "lucide-react-native";

import { Colors } from "@/constants/colors";
import {
  AdminAllergen,
  AdminCategory,
  AdminProduct,
  AdminSubmission,
  approveAdminSubmission,
  fetchAdminAllergens,
  fetchAdminCategories,
  fetchAdminProducts,
  fetchAdminSubmissionDetail,
  rejectAdminSubmission,
} from "@/services/adminService";

const LEVELS = ["present", "traces", "fort"] as const;

export default function SubmissionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const numId = Number(id);

  const [submission, setSubmission] = useState<AdminSubmission | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [rawCategories, setRawCategories] = useState<AdminCategory[]>([]);
  const [selectedParentCategory, setSelectedParentCategory] =
    useState<AdminCategory | null>(null);
  const [allAllergens, setAllAllergens] = useState<AdminAllergen[]>([]);
  const [allProducts, setAllProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);

  // Editable fields
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [barcode, setBarcode] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [selectedAllergens, setSelectedAllergens] = useState<
    { allergenId: number; level: string }[]
  >([]);

  // Alternatives
  const [selectedAlternatives, setSelectedAlternatives] = useState<
    AdminProduct[]
  >([]);
  const [altSearch, setAltSearch] = useState("");
  const [showAltResults, setShowAltResults] = useState(false);

  // UI state
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [imageZoomVisible, setImageZoomVisible] = useState(false);
  const [zoomUri, setZoomUri] = useState("");
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sub, cats, allergs, prods] = await Promise.all([
        fetchAdminSubmissionDetail(numId),
        fetchAdminCategories(),
        fetchAdminAllergens(),
        fetchAdminProducts(),
      ]);
      setSubmission(sub);
      setName(sub.name || "");
      setBrand(sub.brand || "");
      setBarcode(sub.barcode || "");
      setIngredients(sub.ingredients || "");
      setCategoryId(sub.categoryId ?? null);
      setAllProducts(prods);
      // Pre-select the main image (or first gallery image)
      const firstImg =
        sub.imageUrl ||
        (sub.images && sub.images.length > 0 ? sub.images[0].url : null);
      setSelectedImageUrl(firstImg ?? null);
      setSelectedAllergens(
        (sub.allergens ?? []).map((a) => ({
          allergenId: a.allergenId,
          level: a.level,
        })),
      );

      // Keep raw hierarchical categories for the picker
      setRawCategories(cats);
      // Flatten for name lookup
      const flat: AdminCategory[] = [];
      for (const c of cats) {
        flat.push(c);
        if (c.children) flat.push(...c.children);
      }
      setCategories(flat);
      setAllAllergens(allergs);
    } finally {
      setLoading(false);
    }
  }, [numId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleAllergen = (allergenId: number) => {
    setSelectedAllergens((prev) => {
      const exists = prev.find((a) => a.allergenId === allergenId);
      if (exists) {
        return prev.filter((a) => a.allergenId !== allergenId);
      }
      return [...prev, { allergenId, level: "present" }];
    });
  };

  const setAllergenLevel = (allergenId: number, level: string) => {
    setSelectedAllergens((prev) =>
      prev.map((a) => (a.allergenId === allergenId ? { ...a, level } : a)),
    );
  };

  const handleApprove = async () => {
    if (!name.trim()) {
      Alert.alert("Champ requis", "Le nom du produit est obligatoire.");
      return;
    }
    if (!categoryId) {
      Alert.alert("Champ requis", "Veuillez choisir une catégorie.");
      return;
    }
    setSaving(true);
    try {
      await approveAdminSubmission(numId, {
        name: name.trim(),
        brand: brand.trim() || undefined,
        barcode: barcode.trim() || undefined,
        ingredients: ingredients.trim() || undefined,
        categoryId,
        allergens: selectedAllergens,
        alternatives: selectedAlternatives.map((p) => p.id),
        imageUrl: selectedImageUrl ?? undefined,
      });
      Alert.alert(
        "Produit approuvé ✅",
        `"${name}" a été ajouté à la base de données. L'utilisateur a été notifié.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch {
      Alert.alert("Erreur", "Impossible d'approuver. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      Alert.alert("Motif requis", "Veuillez saisir la raison du refus.");
      return;
    }
    setSaving(true);
    try {
      await rejectAdminSubmission(numId, rejectReason.trim());
      setRejectModalVisible(false);
      Alert.alert(
        "Soumission refusée ❌",
        "L'utilisateur a été notifié du refus.",
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch {
      Alert.alert("Erreur", "Impossible de rejeter. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Chargement…</Text>
      </View>
    );
  }

  if (!submission) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Soumission introuvable.</Text>
      </View>
    );
  }

  const categoryName =
    categories.find((c) => c.id === categoryId)?.name ?? "Choisir…";
  const isPending = submission.status === "pending";

  return (
    <>
      {/* Reject modal */}
      <Modal
        visible={rejectModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Refuser la soumission</Text>
            <Text style={styles.fieldLabel}>Motif du refus *</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              multiline
              numberOfLines={3}
              placeholder="Expliquez pourquoi ce produit est refusé…"
              placeholderTextColor={Colors.textMuted}
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setRejectModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.rejectBtn, saving && { opacity: 0.6 }]}
                onPress={() => void handleReject()}
                disabled={saving}
              >
                <XCircle size={16} color={Colors.surface} />
                <Text style={styles.actionBtnText}>
                  {saving ? "Envoi…" : "Confirmer le refus"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.back()}
            >
              <ArrowLeft size={22} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Examen soumission</Text>
          </View>

          {/* Image zoom modal */}
          <Modal
            visible={imageZoomVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setImageZoomVisible(false)}
            statusBarTranslucent
          >
            <View style={styles.zoomOverlay}>
              <TouchableOpacity
                style={styles.zoomClose}
                onPress={() => setImageZoomVisible(false)}
              >
                <XCircle size={32} color="#fff" />
              </TouchableOpacity>
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.zoomScrollContent}
                maximumZoomScale={5}
                minimumZoomScale={1}
                bouncesZoom
                centerContent
              >
                <Image
                  source={{ uri: zoomUri }}
                  style={styles.zoomImage}
                  contentFit="contain"
                />
              </ScrollView>
            </View>
          </Modal>

          {/* Product image + submitter info */}
          <View style={styles.topCard}>
            {/* Main selected image */}
            {selectedImageUrl ? (
              <TouchableOpacity
                onPress={() => {
                  setZoomUri(selectedImageUrl);
                  setImageZoomVisible(true);
                }}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: selectedImageUrl }}
                  style={styles.productImage}
                  contentFit="cover"
                />
                <View style={styles.zoomHint}>
                  <Text style={styles.zoomHintText}>🔍</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={[styles.productImage, styles.imageFallback]}>
                <Package size={40} color={Colors.textMuted} />
              </View>
            )}
            <View style={styles.topInfo}>
              <Text style={styles.submitterLabel}>Soumis par</Text>
              <Text style={styles.submitterName}>
                {submission.submittedBy?.name || "Inconnu"}
              </Text>
              <Text style={styles.submitterEmail}>
                {submission.submittedBy?.email}
              </Text>
              <Text style={styles.submittedDate}>
                {new Date(submission.submittedAt).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  isPending ? styles.statusPending : styles.statusDone,
                ]}
              >
                <Text style={styles.statusText}>
                  {isPending
                    ? "En attente"
                    : submission.status === "approved"
                      ? "Approuvé"
                      : "Refusé"}
                </Text>
              </View>
            </View>
          </View>

          {/* Photo gallery — shown when there are multiple submitted images */}
          {(submission.images ?? []).length > 1 && (
            <View style={styles.galleryCard}>
              <Text style={styles.galleryLabel}>
                Photos soumises — touchez pour définir la photo principale
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryContent}
              >
                {(submission.images ?? []).map((img) => {
                  const isSelected = selectedImageUrl === img.url;
                  return (
                    <TouchableOpacity
                      key={img.id}
                      style={[
                        styles.galleryThumb,
                        isSelected && styles.galleryThumbSelected,
                      ]}
                      onPress={() => setSelectedImageUrl(img.url)}
                      onLongPress={() => {
                        setZoomUri(img.url);
                        setImageZoomVisible(true);
                      }}
                      activeOpacity={0.75}
                    >
                      <Image
                        source={{ uri: img.url }}
                        style={styles.galleryThumbImage}
                        contentFit="cover"
                      />
                      {isSelected && (
                        <View style={styles.galleryCheckOverlay}>
                          <CheckCircle size={18} color="#fff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Editable fields */}
          <Text style={styles.sectionTitle}>Détails du produit</Text>

          <Text style={styles.fieldLabel}>Nom du produit *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Nom du produit"
            placeholderTextColor={Colors.textMuted}
            editable={isPending}
          />

          <Text style={styles.fieldLabel}>Marque</Text>
          <TextInput
            style={styles.input}
            value={brand}
            onChangeText={setBrand}
            placeholder="Marque"
            placeholderTextColor={Colors.textMuted}
            editable={isPending}
          />

          <Text style={styles.fieldLabel}>Code-barres</Text>
          <TextInput
            style={styles.input}
            value={barcode}
            onChangeText={setBarcode}
            placeholder="Code-barres"
            placeholderTextColor={Colors.textMuted}
            keyboardType="numeric"
            editable={isPending}
          />

          <Text style={styles.fieldLabel}>Ingrédients</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={ingredients}
            onChangeText={setIngredients}
            placeholder="Liste des ingrédients"
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={3}
            editable={isPending}
          />

          {/* Category picker */}
          <Text style={styles.fieldLabel}>Catégorie *</Text>
          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={() => {
              if (!isPending) return;
              setSelectedParentCategory(null);
              setShowCategoryPicker(true);
            }}
            disabled={!isPending}
          >
            <Text
              style={[
                styles.pickerBtnText,
                !categoryId && { color: Colors.textMuted },
              ]}
            >
              {categoryName}
            </Text>
            <ChevronDown size={18} color={Colors.textSecondary} />
          </TouchableOpacity>

          <Modal
            visible={showCategoryPicker}
            transparent
            animationType="slide"
            onRequestClose={() => {
              setSelectedParentCategory(null);
              setShowCategoryPicker(false);
            }}
          >
            <View style={styles.catModalOverlay}>
              <View style={styles.catModalSheet}>
                {selectedParentCategory === null ? (
                  // Step 1: parent categories
                  <>
                    <Text style={styles.catModalTitle}>Catégorie parente</Text>
                    <FlatList
                      data={rawCategories}
                      keyExtractor={(item) => String(item.id)}
                      style={styles.catModalScroll}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={styles.dropdownItem}
                          onPress={() => {
                            if (!item.children || item.children.length === 0) {
                              setCategoryId(item.id);
                              setShowCategoryPicker(false);
                            } else {
                              setSelectedParentCategory(item);
                            }
                          }}
                        >
                          <Text style={styles.dropdownItemText}>
                            {item.name}
                          </Text>
                          {item.children && item.children.length > 0 && (
                            <Text style={styles.dropdownArrow}>›</Text>
                          )}
                        </TouchableOpacity>
                      )}
                    />
                    <TouchableOpacity
                      style={styles.dropdownCancel}
                      onPress={() => setShowCategoryPicker(false)}
                    >
                      <Text style={styles.dropdownCancelText}>Annuler</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  // Step 2: children of selected parent
                  <>
                    <View style={styles.catModalTitleRow}>
                      <TouchableOpacity
                        onPress={() => setSelectedParentCategory(null)}
                      >
                        <Text style={styles.catModalBack}>‹ Retour</Text>
                      </TouchableOpacity>
                      <Text style={styles.catModalTitle}>
                        {selectedParentCategory.name}
                      </Text>
                    </View>
                    <FlatList
                      data={selectedParentCategory.children ?? []}
                      keyExtractor={(item) => String(item.id)}
                      style={styles.catModalScroll}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={[
                            styles.dropdownItem,
                            categoryId === item.id &&
                              styles.dropdownItemSelected,
                          ]}
                          onPress={() => {
                            setCategoryId(item.id);
                            setSelectedParentCategory(null);
                            setShowCategoryPicker(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              categoryId === item.id &&
                                styles.dropdownItemTextSelected,
                            ]}
                          >
                            {item.name}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                    <TouchableOpacity
                      style={styles.dropdownCancel}
                      onPress={() => {
                        setSelectedParentCategory(null);
                        setShowCategoryPicker(false);
                      }}
                    >
                      <Text style={styles.dropdownCancelText}>Annuler</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          </Modal>

          {/* Allergens */}
          <Text style={styles.sectionTitle}>Allergènes</Text>
          <View style={styles.allergenGrid}>
            {allAllergens.map((allergen) => {
              const selected = selectedAllergens.find(
                (a) => a.allergenId === allergen.id,
              );
              return (
                <View key={allergen.id} style={styles.allergenRow}>
                  <TouchableOpacity
                    style={[
                      styles.allergenChip,
                      selected && styles.allergenChipSelected,
                    ]}
                    onPress={() => isPending && toggleAllergen(allergen.id)}
                    disabled={!isPending}
                  >
                    <Text
                      style={[
                        styles.allergenChipText,
                        selected && styles.allergenChipTextSelected,
                      ]}
                    >
                      {allergen.name}
                    </Text>
                  </TouchableOpacity>
                  {selected && isPending && (
                    <View style={styles.levelPicker}>
                      {LEVELS.map((lvl) => (
                        <TouchableOpacity
                          key={lvl}
                          style={[
                            styles.levelBtn,
                            selected.level === lvl && styles.levelBtnActive,
                          ]}
                          onPress={() => setAllergenLevel(allergen.id, lvl)}
                        >
                          <Text
                            style={[
                              styles.levelBtnText,
                              selected.level === lvl &&
                                styles.levelBtnTextActive,
                            ]}
                          >
                            {lvl}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Alternatives */}
          <Text style={styles.sectionTitle}>Produits alternatifs</Text>
          <Text style={[styles.fieldLabel, { marginBottom: 8 }]}>
            Cherchez un produit sûr à proposer comme alternative
          </Text>

          {isPending && (
            <>
              <View style={styles.altSearchRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  value={altSearch}
                  onChangeText={(t) => {
                    setAltSearch(t);
                    setShowAltResults(t.trim().length > 0);
                  }}
                  placeholder="Rechercher un produit…"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>

              {showAltResults && (
                <View style={styles.altDropdown}>
                  {allProducts
                    .filter(
                      (p) =>
                        p.name
                          .toLowerCase()
                          .includes(altSearch.toLowerCase()) &&
                        !selectedAlternatives.find((s) => s.id === p.id),
                    )
                    .slice(0, 8)
                    .map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        style={styles.altDropdownItem}
                        onPress={() => {
                          setSelectedAlternatives((prev) => [...prev, p]);
                          setAltSearch("");
                          setShowAltResults(false);
                        }}
                      >
                        <Text style={styles.altDropdownText}>{p.name}</Text>
                        {p.brand ? (
                          <Text style={styles.altDropdownSub}>{p.brand}</Text>
                        ) : null}
                      </TouchableOpacity>
                    ))}
                  {allProducts.filter(
                    (p) =>
                      p.name.toLowerCase().includes(altSearch.toLowerCase()) &&
                      !selectedAlternatives.find((s) => s.id === p.id),
                  ).length === 0 && (
                    <Text style={styles.altDropdownEmpty}>Aucun résultat</Text>
                  )}
                </View>
              )}
            </>
          )}

          {selectedAlternatives.length > 0 && (
            <View style={styles.altChips}>
              {selectedAlternatives.map((p) => (
                <View key={p.id} style={styles.altChip}>
                  <Text style={styles.altChipText}>{p.name}</Text>
                  {isPending && (
                    <TouchableOpacity
                      onPress={() =>
                        setSelectedAlternatives((prev) =>
                          prev.filter((s) => s.id !== p.id),
                        )
                      }
                    >
                      <XCircle size={14} color={Colors.primary} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Actions */}
          {isPending && (
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.rejectBtn, saving && { opacity: 0.6 }]}
                onPress={() => setRejectModalVisible(true)}
                disabled={saving}
              >
                <XCircle size={18} color={Colors.surface} />
                <Text style={styles.actionBtnText}>Rejeter</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.approveBtn, saving && { opacity: 0.6 }]}
                onPress={() => void handleApprove()}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={Colors.surface} size="small" />
                ) : (
                  <>
                    <CheckCircle size={18} color={Colors.surface} />
                    <Text style={styles.actionBtnText}>
                      Approuver et ajouter
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {!isPending && (
            <View style={styles.doneNotice}>
              <Text style={styles.doneNoticeText}>
                Cette soumission a déjà été traitée (
                {submission.status === "approved" ? "approuvée" : "refusée"}).
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 56, paddingBottom: 48 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    gap: 12,
    backgroundColor: Colors.background,
  },
  loadingText: { color: Colors.textSecondary, fontSize: 16 },
  headerRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  topCard: {
    flexDirection: "row" as const,
    gap: 16,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  productImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  zoomHint: {
    position: "absolute" as const,
    bottom: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  zoomHintText: {
    fontSize: 12,
  },
  zoomOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  zoomClose: {
    position: "absolute" as const,
    top: 54,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  zoomScrollContent: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  zoomImage: {
    width: Dimensions.get("window").width,
    height: Dimensions.get("window").height * 0.85,
  },
  imageFallback: {
    backgroundColor: `${Colors.primary}10`,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  topInfo: { flex: 1 },
  submitterLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: "uppercase" as const,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  submitterName: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  submitterEmail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  submittedDate: { fontSize: 12, color: Colors.textMuted, marginBottom: 8 },
  statusBadge: {
    alignSelf: "flex-start" as const,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusPending: { backgroundColor: `${Colors.warning}25` },
  statusDone: { backgroundColor: `${Colors.success}20` },
  statusText: { fontSize: 12, fontWeight: "600" as const, color: Colors.text },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: Colors.textMuted,
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
    marginBottom: 12,
    marginTop: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.surface,
    marginBottom: 14,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top" as const,
  },
  pickerBtn: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    marginBottom: 4,
  },
  pickerBtnText: {
    fontSize: 15,
    color: Colors.text,
  },
  dropdownList: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
    overflow: "hidden" as const,
  },
  catModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end" as const,
  },
  catModalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 36,
    maxHeight: "70%",
  },
  catModalTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: Colors.text,
    textAlign: "center" as const,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  catModalScroll: {
    paddingHorizontal: 8,
  },
  dropdownItem: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  dropdownItemSelected: { backgroundColor: `${Colors.primary}12` },
  dropdownItemText: { fontSize: 14, color: Colors.text },
  dropdownItemTextSelected: {
    color: Colors.primary,
    fontWeight: "700" as const,
  },
  dropdownParentText: { fontWeight: "700" as const },
  dropdownArrow: {
    fontSize: 18,
    color: Colors.textMuted,
    marginLeft: "auto" as const,
  },
  dropdownCancel: {
    marginTop: 8,
    marginHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center" as const,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  dropdownCancelText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: "600" as const,
  },
  catModalTitleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  catModalBack: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  allergenGrid: { gap: 10, marginBottom: 24 },
  allergenRow: { gap: 6 },
  allergenChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignSelf: "flex-start" as const,
  },
  allergenChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}12`,
  },
  allergenChipText: { fontSize: 14, color: Colors.textSecondary },
  allergenChipTextSelected: {
    color: Colors.primary,
    fontWeight: "700" as const,
  },
  levelPicker: {
    flexDirection: "row" as const,
    gap: 6,
    marginLeft: 4,
  },
  levelBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  levelBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  levelBtnText: { fontSize: 12, color: Colors.textSecondary },
  levelBtnTextActive: { color: Colors.surface, fontWeight: "700" as const },
  actionsRow: {
    flexDirection: "row" as const,
    gap: 12,
    marginTop: 8,
  },
  approveBtn: {
    flex: 2,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    backgroundColor: Colors.success,
    borderRadius: 14,
    paddingVertical: 15,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
    backgroundColor: Colors.danger,
    borderRadius: 14,
    paddingVertical: 15,
  },
  actionBtnText: {
    color: Colors.surface,
    fontWeight: "700" as const,
    fontSize: 15,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center" as const,
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.textSecondary,
  },
  doneNotice: {
    backgroundColor: `${Colors.info}10`,
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  doneNoticeText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center" as const,
  },
  altSearchRow: {
    flexDirection: "row" as const,
    gap: 8,
    marginBottom: 8,
  },
  altDropdown: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
    overflow: "hidden" as const,
  },
  altDropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  altDropdownText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "600" as const,
  },
  altDropdownSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  altDropdownEmpty: {
    padding: 12,
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: "center" as const,
  },
  altChips: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
    marginBottom: 16,
  },
  altChip: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    backgroundColor: `${Colors.primary}18`,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  altChipText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end" as const,
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: "row" as const,
    gap: 12,
  },
  galleryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  galleryLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: "uppercase" as const,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  galleryContent: {
    gap: 8,
    paddingRight: 4,
  },
  galleryThumb: {
    width: 76,
    height: 76,
    borderRadius: 10,
    overflow: "hidden" as const,
    borderWidth: 2,
    borderColor: "transparent",
  },
  galleryThumbSelected: {
    borderColor: Colors.success,
    borderWidth: 2.5,
  },
  galleryThumbImage: {
    width: 76,
    height: 76,
  },
  galleryCheckOverlay: {
    position: "absolute" as const,
    bottom: 4,
    right: 4,
    backgroundColor: Colors.success,
    borderRadius: 10,
    padding: 2,
  },
});
