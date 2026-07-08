import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import {
  Phone,
  AlertTriangle,
  HeartPulse,
  Stethoscope,
  BookOpen,
  BriefcaseMedical,
  Users,
  AlertOctagon,
} from "lucide-react-native";

import { Colors } from "@/constants/colors";
import { EMERGENCY_CONTACTS, SAFETY_TIPS } from "@/constants/allergens";

function EmergencyCard({
  contact,
}: {
  contact: (typeof EMERGENCY_CONTACTS)[0];
}) {
  const handleCall = () => {
    void Linking.openURL(`tel:${contact.number.replace(/\s/g, "")}`);
  };

  return (
    <TouchableOpacity style={styles.emergencyCard} onPress={handleCall}>
      <View style={styles.emergencyIcon}>
        <Phone size={24} color={Colors.danger} />
      </View>
      <View style={styles.emergencyContent}>
        <Text style={styles.emergencyNumber}>{contact.number}</Text>
        <Text style={styles.emergencyName}>{contact.name}</Text>
        <Text style={styles.emergencyDesc}>{contact.description}</Text>
      </View>
    </TouchableOpacity>
  );
}

function TipCard({
  tip,
  icon: Icon,
}: {
  tip: (typeof SAFETY_TIPS)[0];
  icon: typeof Phone;
}) {
  return (
    <View style={styles.tipCard}>
      <View style={styles.tipIcon}>
        <Icon size={24} color={Colors.primary} />
      </View>
      <View style={styles.tipContent}>
        <Text style={styles.tipTitle}>{tip.title}</Text>
        <Text style={styles.tipText}>{tip.content}</Text>
      </View>
    </View>
  );
}

const iconMap: Record<string, typeof Phone> = {
  BookOpen,
  BriefcaseMedical,
  Users,
  AlertTriangle,
};

export default function AdviceScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <AlertTriangle size={28} color={Colors.danger} />
          <Text style={styles.title}>Sécurité & Conseils</Text>
        </View>
        <Text style={styles.subtitle}>
          Contacts d'urgence et conseils de sécurité
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AlertTriangle size={20} color={Colors.danger} />
          <Text style={styles.sectionTitle}>Numéros d'urgence (Algérie)</Text>
        </View>

        {EMERGENCY_CONTACTS.map((contact, index) => (
          <EmergencyCard key={index} contact={contact} />
        ))}
      </View>

      <View style={styles.reactionCard}>
        <View style={styles.reactionHeader}>
          <HeartPulse size={28} color={Colors.danger} />
          <Text style={styles.reactionTitle}>
            Signes d'une réaction allergique
          </Text>
        </View>

        <View style={styles.symptomsList}>
          <View style={styles.symptomRow}>
            <View style={styles.bullet} />
            <Text style={styles.symptomText}>
              Difficulté à respirer ou sifflement
            </Text>
          </View>
          <View style={styles.symptomRow}>
            <View style={styles.bullet} />
            <Text style={styles.symptomText}>
              Gonflement du visage, des lèvres ou de la gorge
            </Text>
          </View>
          <View style={styles.symptomRow}>
            <View style={styles.bullet} />
            <Text style={styles.symptomText}>
              Palpitations ou étourdissements
            </Text>
          </View>
          <View style={styles.symptomRow}>
            <View style={styles.bullet} />
            <Text style={styles.symptomText}>
              Éruption cutanée sévère ou urticaire
            </Text>
          </View>
        </View>

        <View style={styles.urgentBanner}>
          <AlertOctagon size={20} color={Colors.surface} />
          <Text style={styles.urgentText}>
            En cas de symptômes graves, appelez le SAMU (15) immédiatement
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Stethoscope size={20} color={Colors.primary} />
          <Text style={styles.sectionTitle}>Conseils de sécurité</Text>
        </View>

        {SAFETY_TIPS.map((tip) => (
          <TipCard
            key={tip.id}
            tip={tip}
            icon={iconMap[tip.icon] || BookOpen}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  emergencyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: Colors.danger,
  },
  emergencyIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: `${Colors.danger}15`,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  emergencyContent: {
    flex: 1,
  },
  emergencyNumber: {
    fontSize: 24,
    fontWeight: "bold" as const,
    color: Colors.danger,
    fontFamily: "monospace",
  },
  emergencyName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: Colors.text,
    marginTop: 2,
  },
  emergencyDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  reactionCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    marginTop: 24,
    padding: 20,
    borderRadius: 20,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  reactionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  reactionTitle: {
    fontSize: 18,
    fontWeight: "bold" as const,
    color: Colors.danger,
  },
  symptomsList: {
    gap: 10,
    marginBottom: 16,
  },
  symptomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
  },
  symptomText: {
    fontSize: 15,
    color: Colors.text,
  },
  urgentBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.danger,
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  urgentText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.surface,
  },
  tipCard: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.text,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
