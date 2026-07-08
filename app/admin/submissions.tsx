/**
 * PAGE ADMIN : admin/submissions.tsx — Soumissions en attente
 *
 * RÔLE :
 *   Examiner les produits soumis par les utilisateurs et les approuver ou rejeter.
 *
 * APPELS API :
 *   GET  /api/admin/submissions/pending        → liste des soumissions en attente
 *   GET  /api/admin/submissions                → toutes les soumissions (tous statuts)
 *   PUT  /api/submissions/admin/:id/approve    → approuver → crée Product + envoie Notification
 *   PUT  /api/submissions/admin/:id/reject     → rejeter avec raison → envoie Notification
 *
 * FLUX :
 *   1. L'utilisateur scanne un produit inconnu dans scan.tsx
 *   2. Il soumet nom + photos → Submission créée (status = pending)
 *   3. L'admin voit la soumission ici
 *   4a. APPROBATION → Product créé en base → Notification envoyée à l'utilisateur
 *   4b. REJET → Raison saisie → Notification envoyée à l'utilisateur
 *   5. L'utilisateur voit la réponse dans notifications.tsx
 *
 * RELATIONS :
 *   - scan.tsx              → source des soumissions
 *   - notifications.tsx     → destination des notifications générées
 *   - admin/products.tsx    → les produits approuvés apparaissent ensuite ici
 *   - adminService          → gère tous les appels API admin
 */
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { CheckCircle, XCircle, User, Package, X } from "lucide-react-native";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { resolveUploadUrl } from "@/api";
import {
  AdminSubmission,
  approveAdminSubmission,
  fetchAdminSubmissions,
  rejectAdminSubmission,
} from "@/services/adminService";

export default function AdminSubmissions() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([]);
  const [loading, setLoading] = useState(false);

  // Reject modal
  const [rejectTarget, setRejectTarget] = useState<AdminSubmission | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminSubmissions();
      setSubmissions(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!user || user.role !== "admin") {
    return <Redirect href="/login" />;
  }

  const handleApprove = async (item: AdminSubmission) => {
    Alert.alert(
      "Approuver la soumission",
      `Approuver "${item.name || "ce produit"}" et l'ajouter à la base ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Approuver",
          onPress: async () => {
            try {
              await approveAdminSubmission(item.id);
              await loadData();
            } catch {
              Alert.alert("Erreur", "Impossible d'approuver la soumission.");
            }
          },
        },
      ],
    );
  };

  const openRejectModal = (item: AdminSubmission) => {
    setRejectTarget(item);
    setRejectReason("");
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      Alert.alert("Motif requis", "Veuillez indiquer la raison du refus.");
      return;
    }
    setIsRejecting(true);
    try {
      await rejectAdminSubmission(rejectTarget.id, rejectReason.trim());
      setRejectTarget(null);
      await loadData();
    } catch {
      Alert.alert("Erreur", "Impossible de rejeter la soumission.");
    } finally {
      setIsRejecting(false);
    }
  };

  const pending = submissions.filter((s) => s.status === "pending");
  const others = submissions.filter((s) => s.status !== "pending");

  const renderCard = (item: AdminSubmission) => {
    const imageUrl = item.imageUrl ? resolveUploadUrl(item.imageUrl) : null;
    const isPending = item.status === "pending";

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => router.push(`/admin/submission/${item.id}`)}
      >
        <View style={styles.cardTop}>
          {/* Product image */}
          <View style={styles.imageWrapper}>
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={styles.productImage}
                contentFit="cover"
              />
            ) : (
              <View style={[styles.productImage, styles.imageFallback]}>
                <Package size={28} color={Colors.textMuted} />
              </View>
            )}
          </View>

          {/* Product info */}
          <View style={styles.cardInfo}>
            {item.name ? (
              <Text style={styles.productName} numberOfLines={2}>
                {item.name}
              </Text>
            ) : null}
            {item.brand && (
              <Text style={styles.productBrand}>{item.brand}</Text>
            )}
            {item.barcode && (
              <Text style={styles.productBarcode}>{item.barcode}</Text>
            )}
            <View
              style={[
                styles.statusBadge,
                item.status === "approved"
                  ? styles.statusApproved
                  : item.status === "rejected"
                    ? styles.statusRejected
                    : styles.statusPending,
              ]}
            >
              <Text style={styles.statusText}>
                {item.status === "approved"
                  ? "Approuvé"
                  : item.status === "rejected"
                    ? "Refusé"
                    : "En attente"}
              </Text>
            </View>
          </View>
        </View>

        {/* Submitted by */}
        {item.submittedBy && (
          <View style={styles.userRow}>
            <User size={14} color={Colors.textMuted} />
            <Text style={styles.userText}>
              {item.submittedBy.name
                ? `${item.submittedBy.name} (${item.submittedBy.email})`
                : item.submittedBy.email}
            </Text>
          </View>
        )}

        <Text style={styles.dateText}>
          {new Date(item.submittedAt).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </Text>

        {/* Actions for pending only */}
        {isPending && (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.approveButton}
              onPress={(e) => {
                e.stopPropagation?.();
                void handleApprove(item);
              }}
            >
              <CheckCircle size={16} color={Colors.surface} />
              <Text style={styles.actionText}>Approuver</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.rejectButton}
              onPress={(e) => {
                e.stopPropagation?.();
                openRejectModal(item);
              }}
            >
              <XCircle size={16} color={Colors.surface} />
              <Text style={styles.actionText}>Rejeter</Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <>
      {/* Reject reason modal */}
      <Modal
        visible={rejectTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setRejectTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Refuser la soumission</Text>
              <TouchableOpacity onPress={() => setRejectTarget(null)}>
                <X size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Produit :{" "}
              <Text style={{ fontWeight: "700" }}>
                {rejectTarget?.name || "Inconnu"}
              </Text>
            </Text>
            <Text style={styles.fieldLabel}>Motif du refus *</Text>
            <TextInput
              style={styles.textInput}
              multiline
              numberOfLines={3}
              placeholder="Expliquez pourquoi ce produit est refusé…"
              placeholderTextColor={Colors.textMuted}
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setRejectTarget(null)}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmRejectButton,
                  isRejecting && { opacity: 0.6 },
                ]}
                onPress={() => void handleConfirmReject()}
                disabled={isRejecting}
              >
                <Text style={styles.actionText}>
                  {isRejecting ? "Envoi…" : "Confirmer le refus"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>Soumissions</Text>
            <Text style={styles.subtitle}>
              {pending.length} en attente · {others.length} traitées
            </Text>
          </View>
        </View>

        {loading && <Text style={styles.loadingText}>Chargement…</Text>}

        {pending.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>En attente d'examen</Text>
            {pending.map(renderCard)}
          </>
        )}

        {pending.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <CheckCircle size={48} color={Colors.success} />
            <Text style={styles.emptyText}>Aucune soumission en attente</Text>
          </View>
        )}

        {others.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Traitées</Text>
            {others.map(renderCard)}
          </>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  headerRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "flex-start" as const,
    gap: 12,
    marginBottom: 20,
  },
  headerTextWrap: { flex: 1 },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: { fontSize: 14, color: Colors.textSecondary },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: Colors.textMuted,
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
    marginBottom: 12,
    marginTop: 8,
  },
  loadingText: {
    color: Colors.textSecondary,
    textAlign: "center" as const,
    marginTop: 20,
  },
  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: Colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTop: {
    flexDirection: "row" as const,
    gap: 14,
    marginBottom: 10,
  },
  imageWrapper: {
    borderRadius: 12,
    overflow: "hidden" as const,
  },
  productImage: {
    width: 88,
    height: 88,
    borderRadius: 12,
  },
  imageFallback: {
    backgroundColor: `${Colors.primary}10`,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  cardInfo: { flex: 1 },
  productName: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 2,
  },
  productBrand: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  productBarcode: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: "monospace",
    marginBottom: 6,
  },
  statusBadge: {
    alignSelf: "flex-start" as const,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusPending: { backgroundColor: `${Colors.warning}20` },
  statusApproved: { backgroundColor: `${Colors.success}20` },
  statusRejected: { backgroundColor: `${Colors.danger}20` },
  statusText: { fontSize: 12, fontWeight: "600" as const, color: Colors.text },
  userRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginBottom: 4,
  },
  userText: { fontSize: 13, color: Colors.textSecondary, flex: 1 },
  dateText: { fontSize: 12, color: Colors.textMuted, marginBottom: 12 },
  actionsRow: {
    flexDirection: "row" as const,
    gap: 10,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
    backgroundColor: Colors.success,
    borderRadius: 10,
    padding: 12,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
    backgroundColor: Colors.danger,
    borderRadius: 10,
    padding: 12,
  },
  actionText: {
    color: Colors.surface,
    fontWeight: "700" as const,
    fontSize: 14,
  },
  // Modal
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
  modalHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.background,
    marginBottom: 20,
    textAlignVertical: "top" as const,
  },
  modalActions: {
    flexDirection: "row" as const,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center" as const,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.textSecondary,
  },
  confirmRejectButton: {
    flex: 2,
    backgroundColor: Colors.danger,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center" as const,
  },
});
