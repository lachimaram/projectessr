/**
 * PAGE : notifications.tsx — Notifications
 *
 * RÔLE :
 *   Afficher les réponses de l'admin aux soumissions de produits de l'utilisateur.
 *
 * APPELS API :
 *   GET /api/notifications             → liste des notifications (paginées)
 *   PUT /api/notifications/:id/read    → marquer une notification comme lue
 *   PUT /api/notifications/read-all    → tout marquer comme lu
 *   DELETE /api/notifications/:id      → supprimer une notification
 *
 * TYPES DE NOTIFICATIONS REÇUES :
 *   - Soumission approuvée → le produit a été ajouté à la base de données
 *   - Soumission rejetée   → avec la raison du rejet indiquée par l'admin
 *
 * RELATIONS :
 *   - admin/submissions.tsx → l'admin approuve/rejette → crée la notification
 *   - scan.tsx              → l'utilisateur a soumis un produit inconnu
 *   - notificationService   → gère tous les appels API
 */
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import {
  Bell,
  CheckCheck,
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
} from "lucide-react-native";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import {
  UserNotification,
  clearAllNotifications,
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notificationService";

export default function NotificationsScreen() {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await fetchNotifications();
      setNotifications(result.data);
      setUnreadCount(result.unreadCount);
    } catch {
      // silently ignore errors (e.g. token expired)
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const handleMarkRead = async (id: number) => {
    await markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleDeleteOne = useCallback((id: number) => {
    Alert.alert("Supprimer", "Supprimer cette notification ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => {
          await deleteNotification(id);
          setNotifications((prev) => prev.filter((n) => n.id !== id));
        },
      },
    ]);
  }, []);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      "Tout supprimer",
      "Voulez-vous supprimer toutes les notifications ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer tout",
          style: "destructive",
          onPress: async () => {
            await clearAllNotifications();
            setNotifications([]);
            setUnreadCount(0);
          },
        },
      ],
    );
  }, []);

  const getIcon = (type: string) => {
    if (type === "submission_approved")
      return <CheckCircle size={22} color={Colors.success} />;
    if (type === "submission_rejected")
      return <XCircle size={22} color={Colors.danger} />;
    if (type === "submission_pending" || type === "new_submission")
      return <Clock size={22} color={Colors.warning} />;
    return <Bell size={22} color={Colors.primary} />;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Bell size={28} color={Colors.primary} />
          <Text style={styles.title}>Notifications</Text>
        </View>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.readAllButton}
              onPress={() => void handleMarkAllRead()}
            >
              <CheckCheck size={16} color={Colors.primary} />
              <Text style={styles.readAllText}>Tout lire</Text>
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity
              style={styles.clearAllButton}
              onPress={() => void handleClearAll()}
            >
              <Trash2 size={16} color={Colors.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
          </Text>
        </View>
      )}

      {loading && (
        <ActivityIndicator
          color={Colors.primary}
          size="large"
          style={{ marginTop: 40 }}
        />
      )}

      {!loading && notifications.length === 0 && (
        <View style={styles.emptyState}>
          <Bell size={48} color={Colors.textMuted} />
          <Text style={styles.emptyText}>Aucune notification</Text>
          <Text style={styles.emptySubtext}>
            Vous serez notifié ici lorsque vos soumissions seront examinées.
          </Text>
        </View>
      )}

      {notifications.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[styles.card, !item.isRead && styles.cardUnread]}
          activeOpacity={0.7}
          onPress={() => {
            if (!item.isRead) void handleMarkRead(item.id);
            if (
              item.type === "submission_approved" &&
              item.submission?.productId
            ) {
              router.push(`/product/${item.submission.productId}`);
              return;
            }
            // Admin: tap on new_submission → go to detail
            if (item.type === "new_submission" && item.submission?.id) {
              router.push(`/admin/submission/${item.submission.id}`);
            }
          }}
        >
          <View style={styles.cardLeft}>{getIcon(item.type)}</View>
          <View style={styles.cardBody}>
            <View style={styles.cardTitleRow}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <View style={styles.cardTitleActions}>
                {!item.isRead && <View style={styles.unreadDot} />}
                <TouchableOpacity
                  style={styles.deleteOneButton}
                  onPress={() => void handleDeleteOne(item.id)}
                >
                  <Trash2 size={15} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.cardMessage}>{item.message}</Text>
            <Text style={styles.cardDate}>
              {new Date(item.createdAt).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
            {item.type === "submission_approved" &&
              item.submission?.productId && (
                <TouchableOpacity
                  style={styles.viewProductButton}
                  onPress={() =>
                    router.push(`/product/${item.submission?.productId}`)
                  }
                >
                  <Text style={styles.viewProductButtonText}>
                    Voir le produit
                  </Text>
                </TouchableOpacity>
              )}
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  header: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  headerActions: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  readAllButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    backgroundColor: `${Colors.primary}12`,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  readAllText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.primary,
  },
  clearAllButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: `${Colors.danger}12`,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  badge: {
    backgroundColor: `${Colors.primary}15`,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: "flex-start" as const,
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.primary,
  },
  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: Colors.textSecondary,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center" as const,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  card: {
    flexDirection: "row" as const,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    gap: 14,
    shadowColor: Colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardUnread: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  cardLeft: {
    paddingTop: 2,
  },
  cardBody: { flex: 1 },
  cardTitleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: 4,
  },
  cardTitleActions: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginLeft: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: Colors.text,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginLeft: 8,
  },
  deleteOneButton: {
    marginLeft: 8,
    padding: 4,
  },
  cardMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 6,
  },
  cardDate: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  viewProductButton: {
    marginTop: 10,
    alignSelf: "flex-start" as const,
    backgroundColor: `${Colors.primary}14`,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  viewProductButtonText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "700" as const,
  },
});
