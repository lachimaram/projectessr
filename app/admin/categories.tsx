/**
 * PAGE ADMIN : admin/categories.tsx — Gestion des catégories
 *
 * APPELS API :
 *   GET    /api/categories         → liste toutes les catégories avec enfants
 *   POST   /api/categories         → créer une catégorie
 *   PUT    /api/categories/:id     → renommer / changer le parent
 *   DELETE /api/categories/:id     → supprimer (si aucun produit lié)
 */
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Redirect } from "expo-router";
import { Stack } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import {
  AdminCategory,
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from "@/services/adminService";

export default function AdminCategories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<AdminCategory[]>([]);

  // form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<number | null>(null);

  // parent picker modal
  const [showParentPicker, setShowParentPicker] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await fetchAdminCategories());
    } catch {
      Alert.alert("Erreur", "Impossible de charger les catégories.");
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  if (!user || user.role !== "admin") {
    return <Redirect href="/login" />;
  }

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setParentId(null);
  };

  const handleEdit = (category: AdminCategory) => {
    setEditingId(category.id);
    setName(category.name);
    setParentId(category.parentId ?? null);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Nom requis", "Entrez un nom pour la catégorie.");
      return;
    }
    try {
      if (editingId) {
        await updateAdminCategory(editingId, name.trim(), parentId);
        Alert.alert("Succès", "Catégorie mise à jour.");
      } else {
        await createAdminCategory(name.trim(), parentId);
        Alert.alert("Succès", "Catégorie créée.");
      }
      await loadCategories();
      resetForm();
    } catch {
      Alert.alert("Erreur", "Impossible d'enregistrer la catégorie.");
    }
  };

  const handleDelete = (category: AdminCategory) => {
    Alert.alert(
      "Supprimer la catégorie",
      `Supprimer "${category.name}" ? Les produits liés ne seront pas supprimés, mais cette action échouera si des produits utilisent encore cette catégorie.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAdminCategory(category.id);
              await loadCategories();
              if (editingId === category.id) resetForm();
            } catch {
              Alert.alert(
                "Suppression impossible",
                "Des produits sont encore liés à cette catégorie.",
              );
            }
          },
        },
      ],
    );
  };

  // Flat list of all categories for parent picker (exclude self when editing)
  const parentOptions: AdminCategory[] = categories.filter(
    (c) => c.id !== editingId,
  );

  const selectedParentName =
    parentId !== null
      ? (categories
          .flatMap((c) => [c, ...(c.children ?? [])])
          .find((c) => c.id === parentId)?.name ?? `#${parentId}`)
      : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: "Gestion des catégories" }} />
      <Text style={styles.title}>Catégories</Text>
      <Text style={styles.subtitle}>
        Créez, renommez ou supprimez des catégories et sous-catégories.
      </Text>

      {/* ── Form ── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId
            ? `Modifier la catégorie #${editingId}`
            : "Nouvelle catégorie"}
        </Text>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Nom de la catégorie"
          placeholderTextColor={Colors.textMuted}
        />

        {/* Parent picker */}
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => setShowParentPicker(true)}
        >
          <Text
            style={
              selectedParentName ? styles.pickerText : styles.pickerPlaceholder
            }
          >
            {selectedParentName ?? "Aucune catégorie parente (principale)"}
          </Text>
          <Text style={styles.pickerArrow}>▼</Text>
        </TouchableOpacity>
        {parentId !== null && (
          <TouchableOpacity onPress={() => setParentId(null)}>
            <Text style={styles.clearParent}>✕ Retirer le parent</Text>
          </TouchableOpacity>
        )}

        <Modal visible={showParentPicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>Catégorie parente</Text>
              <FlatList
                data={[
                  {
                    id: null,
                    name: "Aucune (catégorie principale)",
                    parentId: null,
                  } as unknown as AdminCategory,
                  ...parentOptions,
                ]}
                keyExtractor={(item) => String(item.id ?? "none")}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.modalItem,
                      parentId === item.id && styles.modalItemActive,
                    ]}
                    onPress={() => {
                      setParentId(item.id);
                      setShowParentPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalItemText,
                        parentId === item.id && styles.modalItemTextActive,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                )}
              />
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setShowParentPicker(false)}
              >
                <Text style={styles.modalCancelText}>Fermer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => void handleSave()}
        >
          <Text style={styles.primaryButtonText}>
            {editingId ? "Mettre à jour" : "Créer"}
          </Text>
        </TouchableOpacity>
        {editingId && (
          <TouchableOpacity style={styles.secondaryButton} onPress={resetForm}>
            <Text style={styles.secondaryButtonText}>Annuler</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Categories list ── */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Catégories existantes</Text>
        {categories.length === 0 && (
          <Text style={styles.emptyText}>Aucune catégorie trouvée.</Text>
        )}
        {categories.map((parent) => (
          <View key={parent.id}>
            {/* Parent row */}
            <View style={styles.categoryRow}>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryName}>{parent.name}</Text>
                <Text style={styles.categoryMeta}>
                  ID {parent.id} • {(parent.children ?? []).length}{" "}
                  sous-catégorie(s)
                </Text>
              </View>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => handleEdit(parent)}
              >
                <Text style={styles.actionBtnText}>Modifier</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => handleDelete(parent)}
              >
                <Text style={styles.actionBtnText}>Supprimer</Text>
              </TouchableOpacity>
            </View>
            {/* Children rows */}
            {(parent.children ?? []).map((child) => (
              <View
                key={child.id}
                style={[styles.categoryRow, styles.childRow]}
              >
                <View style={styles.categoryInfo}>
                  <Text style={styles.categoryName}>
                    <Text style={styles.childIndent}>↳ </Text>
                    {child.name}
                  </Text>
                  <Text style={styles.categoryMeta}>
                    ID {child.id} • sous-catégorie de {parent.name}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleEdit({ ...child, parentId: parent.id })}
                >
                  <Text style={styles.actionBtnText}>Modifier</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => handleDelete(child)}
                >
                  <Text style={styles.actionBtnText}>Supprimer</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: { fontSize: 15, color: Colors.textSecondary, marginBottom: 20 },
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
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    color: Colors.text,
  },
  pickerButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  pickerText: { color: Colors.text, flex: 1 },
  pickerPlaceholder: { color: Colors.textMuted, flex: 1 },
  pickerArrow: { color: Colors.textMuted, marginLeft: 8 },
  clearParent: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: "600" as const,
    marginBottom: 10,
    marginLeft: 4,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: "center" as const,
    marginBottom: 10,
    marginTop: 4,
  },
  primaryButtonText: { color: Colors.surface, fontWeight: "700" as const },
  secondaryButton: {
    backgroundColor: `${Colors.primary}12`,
    borderRadius: 12,
    padding: 12,
    alignItems: "center" as const,
  },
  secondaryButtonText: { color: Colors.primary, fontWeight: "600" as const },
  emptyText: { color: Colors.textSecondary, fontSize: 13 },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 10,
    gap: 6,
  },
  childRow: {
    marginLeft: 16,
    borderTopColor: Colors.borderLight,
  },
  categoryInfo: { flex: 1 },
  categoryName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  categoryMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  childIndent: { color: Colors.textMuted },
  actionBtn: {
    backgroundColor: `${Colors.primary}10`,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  deleteBtn: { backgroundColor: `${Colors.danger}12` },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "70%",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 12,
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  modalItemActive: { backgroundColor: `${Colors.primary}10`, borderRadius: 8 },
  modalItemText: { fontSize: 15, color: Colors.text, paddingHorizontal: 4 },
  modalItemTextActive: { color: Colors.primary, fontWeight: "700" as const },
  modalCancel: {
    marginTop: 12,
    padding: 14,
    alignItems: "center" as const,
    backgroundColor: Colors.surfaceHighlight,
    borderRadius: 12,
  },
  modalCancelText: { color: Colors.textSecondary, fontWeight: "600" as const },
});
