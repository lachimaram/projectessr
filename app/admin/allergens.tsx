/**
 * PAGE ADMIN : admin/allergens.tsx — Gestion des allergènes
 *
 * APPELS API :
 *   GET    /api/allergens       → liste tous les allergènes
 *   POST   /api/allergens       → créer un allergène
 *   PUT    /api/allergens/:id   → modifier un allergène
 *   DELETE /api/allergens/:id   → supprimer un allergène
 */
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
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
import { AdminAllergen, fetchAdminAllergens } from "@/services/adminService";
import { apiFetch } from "@/api";

export default function AdminAllergens() {
  const { user } = useAuth();
  const [allergens, setAllergens] = useState<AdminAllergen[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const load = useCallback(async () => {
    try {
      setAllergens(await fetchAdminAllergens());
    } catch {
      Alert.alert("Erreur", "Impossible de charger les allergènes.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!user || user.role !== "admin") {
    return <Redirect href="/login" />;
  }

  function openCreate() {
    setEditingId(null);
    setName("");
    setSlug("");
    setModalVisible(true);
  }

  function openEdit(a: AdminAllergen) {
    setEditingId(a.id);
    setName(a.name);
    setSlug(a.slug);
    setModalVisible(true);
  }

  async function handleSave() {
    const trimmedName = name.trim();
    const trimmedSlug =
      slug.trim() || trimmedName.toLowerCase().replace(/\s+/g, "-");
    if (!trimmedName) {
      Alert.alert("Erreur", "Le nom est requis.");
      return;
    }
    try {
      if (editingId !== null) {
        await apiFetch(`/allergens/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({ name: trimmedName, slug: trimmedSlug }),
        });
      } else {
        await apiFetch("/allergens", {
          method: "POST",
          body: JSON.stringify({ name: trimmedName, slug: trimmedSlug }),
        });
      }
      setModalVisible(false);
      void load();
    } catch {
      Alert.alert("Erreur", "Impossible de sauvegarder l'allergène.");
    }
  }

  async function handleDelete(a: AdminAllergen) {
    Alert.alert("Supprimer", `Supprimer l'allergène "${a.name}" ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => {
          try {
            await apiFetch(`/allergens/${a.id}`, { method: "DELETE" });
            void load();
          } catch {
            Alert.alert("Erreur", "Impossible de supprimer l'allergène.");
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Gestion des allergènes" }} />
      <View style={styles.header}>
        <Text style={styles.title}>Allergènes</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openCreate}>
          <Text style={styles.addBtnText}>+ Ajouter</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={allergens}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowInfo}>
              <Text style={styles.rowName}>{item.name}</Text>
              <Text style={styles.rowSlug}>{item.slug}</Text>
            </View>
            <View style={styles.rowActions}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => openEdit(item)}
              >
                <Text style={styles.editBtnText}>Modifier</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
              >
                <Text style={styles.deleteBtnText}>Supprimer</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>Aucun allergène trouvé.</Text>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {editingId !== null ? "Modifier allergène" : "Nouvel allergène"}
            </Text>

            <Text style={styles.label}>Nom</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="ex: Gluten"
              placeholderTextColor={Colors.textSecondary}
            />

            <Text style={styles.label}>Slug (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={slug}
              onChangeText={setSlug}
              placeholder="ex: gluten"
              autoCapitalize="none"
              placeholderTextColor={Colors.textSecondary}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 60,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  addBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  addBtnText: {
    color: "#fff",
    fontWeight: "700" as const,
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 10,
  },
  row: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  rowSlug: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rowActions: {
    flexDirection: "row",
    gap: 8,
  },
  editBtn: {
    backgroundColor: `${Colors.primary}20`,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  editBtnText: {
    color: Colors.primary,
    fontWeight: "600" as const,
    fontSize: 13,
  },
  deleteBtn: {
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  deleteBtnText: {
    color: "#DC2626",
    fontWeight: "600" as const,
    fontSize: 13,
  },
  empty: {
    textAlign: "center",
    color: Colors.textSecondary,
    marginTop: 40,
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    width: "100%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: 10,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 20,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: Colors.background,
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontWeight: "600" as const,
  },
  saveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  saveBtnText: {
    color: "#fff",
    fontWeight: "700" as const,
  },
});
