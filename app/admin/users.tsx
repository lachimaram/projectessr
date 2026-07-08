import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Redirect } from "expo-router";
import { ArrowLeft, User as UserIcon } from "lucide-react-native";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import {
  AdminUserRow,
  AdminUserScanRow,
  deleteAdminUser,
  fetchAdminUserScans,
  fetchAdminUsers,
} from "@/services/adminService";

export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);
  const [userScans, setUserScans] = useState<AdminUserScanRow[]>([]);
  const [scansLoading, setScansLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await fetchAdminUsers();
      setUsers(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const openUser = useCallback(async (targetUser: AdminUserRow) => {
    setSelectedUser(targetUser);
    setScansLoading(true);
    try {
      const scans = await fetchAdminUserScans(targetUser.id);
      setUserScans(scans);
    } finally {
      setScansLoading(false);
    }
  }, []);

  const goBack = useCallback(() => {
    setSelectedUser(null);
    setUserScans([]);
  }, []);

  const confirmDeleteUser = useCallback(
    (targetUser: AdminUserRow) => {
      Alert.alert(
        "Supprimer l'utilisateur",
        `Voulez-vous vraiment supprimer le compte de ${targetUser.name} ? Cette action est irréversible.`,
        [
          { text: "Annuler", style: "cancel" },
          {
            text: "Supprimer",
            style: "destructive",
            onPress: async () => {
              try {
                await deleteAdminUser(targetUser.id);
                Alert.alert(
                  "Utilisateur supprimé",
                  "Le compte utilisateur a bien été supprimé.",
                );
                setUsers((prevUsers) =>
                  prevUsers.filter((user) => user.id !== targetUser.id),
                );
                goBack();
              } catch (error) {
                console.warn("Delete admin user failed", error);
                Alert.alert(
                  "Erreur",
                  "Impossible de supprimer cet utilisateur. Réessayez plus tard.",
                );
              }
            },
          },
        ],
      );
    },
    [goBack],
  );

  if (!user || user.role !== "admin") {
    return <Redirect href="/login" />;
  }

  if (selectedUser) {
    return (
      <View style={styles.container}>
        <View style={styles.detailHeader}>
          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <ArrowLeft size={22} color={Colors.primary} />
            <Text style={styles.backText}>Utilisateurs</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.detailContent}>
          <View style={styles.profileCard}>
            {selectedUser.avatarUrl ? (
              <Image
                source={selectedUser.avatarUrl}
                style={styles.avatar}
                contentFit="cover"
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <UserIcon size={36} color={Colors.textMuted} />
              </View>
            )}

            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{selectedUser.name}</Text>
              <Text style={styles.profileEmail}>{selectedUser.email}</Text>
              <View
                style={[
                  styles.roleBadge,
                  selectedUser.role === "admin"
                    ? styles.roleBadgeAdmin
                    : styles.roleBadgeUser,
                ]}
              >
                <Text style={styles.roleBadgeText}>{selectedUser.role}</Text>
              </View>
              <Text style={styles.profileMeta}>
                Inscrit le{" "}
                {new Date(selectedUser.createdAt).toLocaleDateString("fr-FR")}
              </Text>

              {selectedUser.id !== user.id ? (
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => confirmDeleteUser(selectedUser)}
                >
                  <Text style={styles.deleteButtonText}>
                    Supprimer le compte utilisateur
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.deleteHint}>
                  Vous ne pouvez pas supprimer votre propre compte ici.
                </Text>
              )}
            </View>
          </View>

          <Text style={styles.sectionTitle}>Historique des scans</Text>
          {scansLoading ? (
            <ActivityIndicator
              color={Colors.primary}
              style={styles.loadingIndicator}
            />
          ) : userScans.length === 0 ? (
            <Text style={styles.emptyText}>
              Aucun scan pour cet utilisateur.
            </Text>
          ) : (
            userScans.map((scan) => (
              <View key={scan.id} style={styles.scanRow}>
                <View style={styles.scanLeft}>
                  <Text style={styles.scanProduct}>
                    {scan.product?.name ?? "Produit inconnu"}
                  </Text>
                  {scan.product?.brand ? (
                    <Text style={styles.scanMeta}>{scan.product.brand}</Text>
                  ) : null}
                  <Text style={styles.scanMeta}>
                    {new Date(scan.scannedAt).toLocaleString("fr-FR")}
                  </Text>
                </View>
                <View
                  style={[
                    styles.safeBadge,
                    scan.isSafe ? styles.safeBadgeGreen : styles.safeBadgeRed,
                  ]}
                >
                  <Text style={styles.safeBadgeText}>
                    {scan.isSafe ? "Sûr" : "Danger"}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.listHeader}>
        <View>
          <Text style={styles.title}>Utilisateurs</Text>
          <Text style={styles.subtitle}>
            {users.length} utilisateur{users.length !== 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          color={Colors.primary}
          style={styles.loadingIndicator}
          size="large"
        />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.userRow}
              onPress={() => void openUser(item)}
              activeOpacity={0.7}
            >
              {item.avatarUrl ? (
                <Image
                  source={item.avatarUrl}
                  style={styles.rowAvatar}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.rowAvatar, styles.avatarFallback]}>
                  <UserIcon size={22} color={Colors.textMuted} />
                </View>
              )}
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{item.name}</Text>
                <Text style={styles.rowEmail}>{item.email}</Text>
              </View>
              <View
                style={[
                  styles.roleBadge,
                  item.role === "admin"
                    ? styles.roleBadgeAdmin
                    : styles.roleBadgeUser,
                ]}
              >
                <Text style={styles.roleBadgeText}>{item.role}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: { fontSize: 14, color: Colors.textSecondary },
  loadingIndicator: { marginTop: 40 },
  listContent: { paddingHorizontal: 16, paddingBottom: 40 },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  rowAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.border,
  },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: "600" as const, color: Colors.text },
  rowEmail: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  chevron: { fontSize: 22, color: Colors.textMuted },
  detailHeader: {
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: Colors.background,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  backText: { fontSize: 16, color: Colors.primary, fontWeight: "600" as const },
  detailContent: { padding: 20, paddingBottom: 60 },
  profileCard: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    gap: 16,
    alignItems: "flex-start",
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.border,
  },
  avatarFallback: {
    justifyContent: "center",
    alignItems: "center",
  },
  profileInfo: { flex: 1, gap: 4 },
  profileName: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  profileEmail: { fontSize: 14, color: Colors.textSecondary },
  profileMeta: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  roleBadge: {
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
  },
  roleBadgeAdmin: { backgroundColor: `${Colors.primary}20` },
  roleBadgeUser: { backgroundColor: `${Colors.primary}10` },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: Colors.primary,
    textTransform: "capitalize" as const,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center" as const,
    marginTop: 20,
  },
  scanRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  scanLeft: { flex: 1 },
  scanProduct: { fontSize: 15, fontWeight: "600" as const, color: Colors.text },
  scanMeta: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  safeBadge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  safeBadgeGreen: { backgroundColor: "#e6f9ec" },
  safeBadgeRed: { backgroundColor: "#fde8e8" },
  safeBadgeText: { fontSize: 13, fontWeight: "700" as const },
  deleteButton: {
    marginTop: 16,
    backgroundColor: Colors.danger,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  deleteButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: "700" as const,
  },
  deleteHint: {
    marginTop: 16,
    color: Colors.textMuted,
    fontSize: 13,
  },
});
