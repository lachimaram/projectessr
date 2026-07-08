/**
 * PAGE ADMIN : admin/dashboard.tsx — Tableau de bord
 *
 * RÔLE :
 *   Vue d'ensemble de l'activité de l'application (statistiques + accès rapide).
 *
 * APPELS API :
 *   GET /api/admin/activity → retourne :
 *     - Nombre total de produits
 *     - Nombre de soumissions en attente
 *     - Nombre d'utilisateurs inscrits
 *     - Activité récente (derniers scans, soumissions)
 *
 * NAVIGATION :
 *   → admin/products.tsx    → gérer les produits
 *   → admin/submissions.tsx → valider les soumissions
 *   → admin/users.tsx       → voir les utilisateurs
 *
 * RELATIONS :
 *   - adminService.fetchAdminActivity() → appel API
 *   - AuthContext                       → vérifie rôle admin, gère logout
 */
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { Redirect, router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAdminActivity,
  fetchAdminAllergens,
  AdminActivitySummary,
  AdminAllergen,
} from "@/services/adminService";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<AdminActivitySummary | null>(null);
  const [allergens, setAllergens] = useState<AdminAllergen[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [activityRes, allergensList] = await Promise.all([
          fetchAdminActivity(),
          fetchAdminAllergens(),
        ]);
        setSummary(activityRes.summary);
        setAllergens(allergensList);
      } catch (error) {
        console.warn("Unable to load admin data", error);
      }
    };

    void loadData();
  }, []);

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (user.role !== "admin") {
    return <Redirect href="/login" />;
  }

  const quickLinks = [
    {
      title: "Gérer les produits",
      subtitle: "Ajouter, modifier, supprimer",
      route: "/admin/products",
    },
    {
      title: "Gérer les allergènes",
      subtitle: "Ajouter, modifier, supprimer",
      route: "/admin/allergens",
    },
    {
      title: "Gérer les catégories",
      subtitle: "Créer, renommer, supprimer",
      route: "/admin/categories",
    },
    {
      title: "Examiner soumissions",
      subtitle: "Valider ou refuser",
      route: "/admin/submissions",
    },
    {
      title: "Utilisateurs & Activité",
      subtitle: "Profils et historique scans",
      route: "/admin/users",
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>Tableau de bord Admin</Text>
          <Text style={styles.subtitle}></Text>
        </View>
      </View>

      {summary && (
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{summary.usersCount}</Text>
            <Text style={styles.statLabel}>Utilisateurs</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{summary.productsCount}</Text>
            <Text style={styles.statLabel}>Produits</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{summary.allergensCount}</Text>
            <Text style={styles.statLabel}>Allergènes</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{summary.categoriesCount}</Text>
            <Text style={styles.statLabel}>Catégories</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{summary.alternativesCount}</Text>
            <Text style={styles.statLabel}>Alternatives</Text>
          </View>
          <View style={[styles.statCard, styles.statCardPending]}>
            <Text style={[styles.statValue, styles.statValuePending]}>
              {summary.pendingSubmissions}
            </Text>
            <Text style={styles.statLabel}>Soumissions en attente</Text>
          </View>
        </View>
      )}

      <View style={styles.linksCard}>
        <Text style={styles.permissionsTitle}>Actions admin</Text>
        <View style={styles.actionsGrid}>
          {quickLinks.map((item) => (
            <TouchableOpacity
              key={`${item.route}-${item.title}`}
              style={styles.actionCard}
              onPress={() => router.push(item.route as never)}
            >
              <Text style={styles.actionTitle}>{item.title}</Text>
              <Text style={styles.actionSubtitle}>{item.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 20,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: "47%",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  statCardPending: {
    borderWidth: 2,
    borderColor: "#F59E0B",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold" as const,
    color: Colors.primary,
  },
  statValuePending: {
    color: "#F59E0B",
  },
  statLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  linksCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
  },
  permissionsTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.text,
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionCard: {
    width: "48%",
    backgroundColor: `${Colors.primary}10`,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: Colors.primary,
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  allergensCard: {
    marginBottom: 16,
  },
  allergensList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  allergenBadge: {
    backgroundColor: `${Colors.primary}18`,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  allergenBadgeText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600" as const,
  },
});
