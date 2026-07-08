/**
 * PAGE : history.tsx — Historique des scans
 *
 * RÔLE :
 *   Affiche la liste des produits scannés par l'utilisateur avec leur statut de sécurité.
 *
 * APPELS API :
 *   GET    /api/scan/history      → charge l'historique (dédupliqué par produit)
 *   DELETE /api/scan/history/:id  → supprime une entrée
 *   DELETE /api/scan/history      → efface tout l'historique
 *
 * LOGIQUE DE SÉCURITÉ (basée sur allergenDetails.level) :
 *   level = "present" / "fort" → 🔴 danger
 *   level = "traces"           → ⚠️ warning
 *   aucun allergène détecté    → ✅ safe
 *
 * RELATIONS :
 *   - HistoryContext                    → état de l'historique
 *   - AllergenContext.selectedAllergens → comparaison pour le statut
 *   - Navigue vers product/[id]         → au clic sur un produit
 */
import { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Clock,
  ChevronRight,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  History,
} from "lucide-react-native";

import { Colors } from "@/constants/colors";
import { useHistory } from "@/context/HistoryContext";
import { ScanHistoryItem, SafetyStatus } from "@/types";

function formatDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "\u00c0 l'instant";
  if (minutes < 60) return `${minutes} min`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}j`;
  return date.toLocaleDateString("fr-FR", { month: "short", day: "numeric" });
}

function getStatusIcon(status: SafetyStatus) {
  switch (status) {
    case "safe":
      return <CheckCircle2 size={24} color={Colors.success} />;
    case "danger":
      return <AlertTriangle size={24} color={Colors.danger} />;
    case "warning":
      return <AlertCircle size={24} color={Colors.warning} />;
    default:
      return <AlertCircle size={24} color={Colors.textMuted} />;
  }
}

function getStatusColor(status: SafetyStatus): string {
  switch (status) {
    case "safe":
      return Colors.success;
    case "danger":
      return Colors.danger;
    case "warning":
      return Colors.warning;
    default:
      return Colors.textMuted;
  }
}

function getStatusText(status: SafetyStatus): string {
  switch (status) {
    case "safe":
      return "S\u00fbr";
    case "danger":
      return "Allerg\u00e8nes d\u00e9tect\u00e9s";
    case "warning":
      return "Attention";
    default:
      return "Inconnu";
  }
}

function HistoryItem({
  item,
  onDelete,
}: {
  item: ScanHistoryItem;
  onDelete: () => void;
}) {
  const { getSafetyStatus } = useHistory();
  const liveSafety = getSafetyStatus(item.product);
  const resolvedStatus: SafetyStatus = liveSafety.status;
  const resolvedAllergens = liveSafety.detectedAllergens;

  const handlePress = useCallback(() => {
    if (item?.product?.id) {
      router.navigate(`/product/${item.product.id}`);
    }
  }, [item.product?.id]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      "Supprimer",
      "Voulez-vous supprimer cette entrée d'historique ?",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", style: "destructive", onPress: onDelete },
      ],
    );
  }, [onDelete]);

  if (!item?.product) {
    return null;
  }

  return (
    <View style={styles.itemContainer}>
      <TouchableOpacity style={styles.itemMain} onPress={handlePress}>
        <View
          style={[
            styles.statusIndicator,
            { borderColor: getStatusColor(resolvedStatus) },
          ]}
        >
          {item.product.imageUrl ? (
            <Image
              source={{ uri: item.product.imageUrl }}
              style={styles.productThumbnail}
              contentFit="cover"
            />
          ) : (
            getStatusIcon(resolvedStatus)
          )}
          <View
            style={[
              styles.statusDot,
              { backgroundColor: getStatusColor(resolvedStatus) },
            ]}
          />
        </View>

        <View style={styles.itemContent}>
          <Text style={styles.productName} numberOfLines={1}>
            {item.product.name}
          </Text>
          <View style={styles.itemMeta}>
            <Clock size={14} color={Colors.textMuted} />
            <Text style={styles.timeText}>{formatDate(item.scannedAt)}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${getStatusColor(resolvedStatus)}15` },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(resolvedStatus) },
                ]}
              >
                {getStatusText(resolvedStatus)}
              </Text>
            </View>
          </View>
          {resolvedAllergens.length > 0 && (
            <Text style={styles.allergenText}>
              Contains: {resolvedAllergens.join(", ")}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
        <Trash2 size={18} color={Colors.danger} />
      </TouchableOpacity>
    </View>
  );
}

export default function HistoryScreen() {
  const { history, deleteEntry, clearHistory } = useHistory();

  const handleClearHistory = useCallback(() => {
    void clearHistory();
  }, [clearHistory]);

  if (history.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Historique des scans</Text>
        </View>
        <View style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <Clock size={48} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>Aucun scan pour l'instant</Text>
          <Text style={styles.emptyText}>
            Commencez à scanner des produits pour construire votre historique
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <View style={styles.headerTop}>
            <History size={26} color={Colors.primary} />
            <Text style={styles.title}>Historique des scans</Text>
          </View>
          <Text style={styles.subtitle}>
            {history.length} produit{history.length > 1 ? "s" : ""} scanné
            {history.length > 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.clearButton}
          onPress={handleClearHistory}
        >
          <Trash2 size={20} color={Colors.danger} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HistoryItem item={item} onDelete={() => void deleteEntry(item.id)} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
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
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  clearButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: `${Colors.danger}10`,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusIndicator: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: Colors.surfaceHighlight,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 2,
    position: "relative",
  },
  productThumbnail: {
    width: "100%",
    height: "100%",
  },
  statusDot: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  itemContent: {
    flex: 1,
    gap: 6,
  },
  productName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  itemMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timeText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: `${Colors.danger}10`,
    justifyContent: "center",
    alignItems: "center",
  },
  itemMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600" as const,
    textTransform: "uppercase" as const,
  },
  allergenText: {
    fontSize: 12,
    color: Colors.danger,
    fontWeight: "500" as const,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.surfaceHighlight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
});
