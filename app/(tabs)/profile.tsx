/**
 * PAGE : profile.tsx — Profil utilisateur
 *
 * RÔLE :
 *   Gérer les informations du compte de l'utilisateur connecté.
 *
 * APPELS API :
 *   GET    /api/users/me        → chargement du profil (nom, email, avatar)
 *   PUT    /api/users/me        → modifier nom ou email
 *   PUT    /api/users/me        → changer le mot de passe (avec ancien mot de passe)
 *   POST   /api/users/me/avatar → uploader une photo de profil
 *   DELETE /api/users/me        → supprimer le compte définitivement
 *
 * RELATIONS :
 *   - AuthContext.user          → données de l'utilisateur connecté
 *   - AuthContext.updateUser()  → mise à jour locale après modification
 *   - AuthContext.logout()      → déconnexion → retour à roleSelect
 *   - userService               → gère tous les appels API
 */
import { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Modal,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import {
  User,
  LayoutDashboard,
  LogOut,
  Trash2,
  ChevronRight,
  Mail,
  Lock,
  Camera,
  X,
  Eye,
  EyeOff,
  Check,
} from "lucide-react-native";
import { router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useAllergens } from "@/context/AllergenContext";
import { fetchMySubmissions, MySubmission } from "@/services/submissionService";

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

interface PasswordValidation {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

function validatePassword(password: string): PasswordValidation {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };
}

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
  return (
    <View style={styles.requirementItem}>
      {met ? (
        <Check size={14} color={Colors.success} />
      ) : (
        <X size={14} color={Colors.textMuted} />
      )}
      <Text style={[styles.requirementText, met && styles.requirementMet]}>
        {label}
      </Text>
    </View>
  );
}

export default function ProfileScreen() {
  const {
    user,
    logout,
    deleteAccount,
    updateUser,
    uploadProfilePhoto,
    changePassword,
  } = useAuth();
  const { selectedAllergens, availableAllergens } = useAllergens();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);
  const [mySubmissions, setMySubmissions] = useState<MySubmission[]>([]);
  const [showSubmissions, setShowSubmissions] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadSubmissions = async () => {
      try {
        const data = await fetchMySubmissions();
        if (mounted) {
          setMySubmissions(data.slice(0, 8));
        }
      } catch {
        if (mounted) {
          setMySubmissions([]);
        }
      }
    };

    void loadSubmissions();
    return () => {
      mounted = false;
    };
  }, []);

  const isEmailValid = useMemo(
    () => email.length === 0 || validateEmail(email),
    [email],
  );

  const passwordValidation = useMemo(
    () => validatePassword(newPassword),
    [newPassword],
  );
  const isPasswordValid = useMemo(
    () => Object.values(passwordValidation).every(Boolean),
    [passwordValidation],
  );
  const canChangePassword = useMemo(
    () =>
      currentPassword.length > 0 &&
      isPasswordValid &&
      newPassword === confirmNewPassword,
    [currentPassword, isPasswordValid, newPassword, confirmNewPassword],
  );

  const handleSave = async () => {
    if (!validateEmail(email)) {
      Alert.alert("Erreur", "Veuillez entrer une adresse e-mail valide");
      return;
    }
    await updateUser({ name, email });
    Alert.alert("Succès", "Profil mis à jour avec succès");
  };

  const handleLogout = useCallback(async () => {
    Alert.alert("Déconnexion", "Êtes-vous sûr de vouloir vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Déconnexion",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  }, [logout]);

  const handlePickProfilePhoto = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission nécessaire",
        "Veuillez autoriser l'accès à la bibliothèque de photos.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    setIsUploadingPhoto(true);
    try {
      await uploadProfilePhoto(result.assets[0].uri);
      Alert.alert("Succès", "Photo de profil mise à jour avec succès");
    } catch {
      Alert.alert(
        "Erreur",
        "Impossible de mettre à jour votre photo de profil.",
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  }, [uploadProfilePhoto]);

  const handleChangePassword = useCallback(async () => {
    if (!canChangePassword) {
      Alert.alert(
        "Erreur",
        "Veuillez vérifier tous les critères du mot de passe",
      );
      return;
    }

    setIsChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setIsPasswordModalVisible(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      Alert.alert("Succès", "Mot de passe modifié avec succès");
    } catch {
      Alert.alert(
        "Erreur",
        "Impossible de changer le mot de passe. Vérifiez votre mot de passe actuel.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  }, [canChangePassword, changePassword, currentPassword, newPassword]);

  const closePasswordModal = () => {
    setIsPasswordModalVisible(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setShowRequirements(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <User size={26} color={Colors.primary} />
          <Text style={styles.title}>Profil</Text>
        </View>
      </View>

      <View style={styles.avatarSection}>
        <View style={styles.avatarContainer}>
          {user?.avatarUrl ? (
            <Image
              source={user.avatarUrl}
              style={styles.avatarImage}
              contentFit="cover"
            />
          ) : (
            <User size={48} color={Colors.primary} />
          )}
          <TouchableOpacity
            style={styles.cameraButton}
            onPress={() => void handlePickProfilePhoto()}
            disabled={isUploadingPhoto}
          >
            <Camera size={16} color={Colors.surface} />
          </TouchableOpacity>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <TouchableOpacity
          style={styles.changePhotoButton}
          onPress={() => void handlePickProfilePhoto()}
          disabled={isUploadingPhoto}
        >
          <Text style={styles.changePhotoButtonText}>
            {isUploadingPhoto ? "Envoi en cours..." : "Changer la photo"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Informations personnelles</Text>

        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <User size={16} color={Colors.textMuted} />
            <Text style={styles.labelText}>Nom complet</Text>
          </View>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Entrez votre nom"
            placeholderTextColor={Colors.textMuted}
          />
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <Mail size={16} color={Colors.textMuted} />
            <Text style={styles.labelText}>E-mail</Text>
          </View>
          <TextInput
            style={[styles.input, !isEmailValid && styles.inputError]}
            value={email}
            onChangeText={setEmail}
            placeholder="Entrez votre e-mail"
            placeholderTextColor={Colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {!isEmailValid && (
            <Text style={styles.errorText}>
              Veuillez entrer un e-mail valide
            </Text>
          )}
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <Lock size={16} color={Colors.textMuted} />
            <Text style={styles.labelText}>Mot de passe</Text>
          </View>
          <TouchableOpacity
            style={styles.passwordButton}
            onPress={() => setIsPasswordModalVisible(true)}
          >
            <Text style={styles.passwordButtonText}>
              Changer le mot de passe
            </Text>
            <ChevronRight size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Enregistrer</Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mes allergies</Text>
        <View style={styles.allergiesContainer}>
          {selectedAllergens.length === 0 ? (
            <View style={styles.noAllergiesContainer}>
              <Text style={styles.noAllergiesText}>
                Aucune allergie sélectionnée
              </Text>
              <TouchableOpacity
                style={styles.addAllergiesButton}
                onPress={() => router.push("/selectAllergies")}
              >
                <Text style={styles.addAllergiesButtonText}>
                  Ajouter des allergies
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.allergiesList}>
              {selectedAllergens.map((allergenId: string) => {
                const allergen = availableAllergens.find(
                  (a) => a.id === allergenId,
                );
                if (!allergen) return null;
                return (
                  <View
                    key={allergenId}
                    style={[
                      styles.allergyChip,
                      { backgroundColor: `${allergen.color}20` },
                    ]}
                  >
                    <Text
                      style={[
                        styles.allergyChipText,
                        { color: allergen.color },
                      ]}
                    >
                      {allergen.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Compte</Text>

        <View style={styles.submissionsPanel}>
          <TouchableOpacity
            style={styles.submissionsToggle}
            onPress={() => setShowSubmissions((v) => !v)}
          >
            <Text style={styles.submissionsTitle}>
              Mes soumissions récentes
            </Text>
            <ChevronRight
              size={18}
              color={Colors.textMuted}
              style={{
                transform: [{ rotate: showSubmissions ? "90deg" : "0deg" }],
              }}
            />
          </TouchableOpacity>
          {showSubmissions &&
            (mySubmissions.length === 0 ? (
              <Text style={styles.submissionsEmpty}>
                Aucune soumission pour le moment.
              </Text>
            ) : (
              mySubmissions.map((submission) => (
                <View key={submission.id} style={styles.submissionRow}>
                  <View style={styles.submissionMeta}>
                    <Text style={styles.submissionName} numberOfLines={1}>
                      {submission.name || submission.barcode || "Produit"}
                    </Text>
                    <Text style={styles.submissionStatus}>
                      {submission.status === "approved"
                        ? "Approuvée"
                        : submission.status === "rejected"
                          ? "Refusée"
                          : "En attente"}
                    </Text>
                  </View>
                  {submission.status === "approved" && submission.productId && (
                    <TouchableOpacity
                      style={styles.submissionLinkButton}
                      onPress={() =>
                        router.push(`/product/${submission.productId}`)
                      }
                    >
                      <Text style={styles.submissionLinkText}>
                        Voir le produit
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            ))}
        </View>

        {user?.role === "admin" && (
          <TouchableOpacity
            style={[styles.actionButton, styles.adminButton]}
            onPress={() => router.push("/admin/dashboard")}
          >
            <LayoutDashboard size={20} color={Colors.primary} />
            <Text style={[styles.actionText, styles.adminText]}>
              Dashboard Admin
            </Text>
            <ChevronRight size={20} color={Colors.primary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.actionButton} onPress={handleLogout}>
          <LogOut size={20} color={Colors.text} />
          <Text style={styles.actionText}>Déconnexion</Text>
          <ChevronRight size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.versionText}>AllergyGuard v1.0.0</Text>

      <Modal
        visible={isPasswordModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closePasswordModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Changer le mot de passe</Text>
              <TouchableOpacity onPress={closePasswordModal}>
                <X size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalInputGroup}>
                <Text style={styles.modalLabel}>Mot de passe actuel</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    placeholder="Entrez le mot de passe actuel"
                    placeholderTextColor={Colors.textMuted}
                    secureTextEntry={!showCurrentPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                  >
                    {showCurrentPassword ? (
                      <EyeOff size={20} color={Colors.textMuted} />
                    ) : (
                      <Eye size={20} color={Colors.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modalInputGroup}>
                <Text style={styles.modalLabel}>Nouveau mot de passe</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    value={newPassword}
                    onChangeText={(text) => {
                      setNewPassword(text);
                      if (!showRequirements) setShowRequirements(true);
                    }}
                    onFocus={() => setShowRequirements(true)}
                    placeholder="Entrez le nouveau mot de passe"
                    placeholderTextColor={Colors.textMuted}
                    secureTextEntry={!showNewPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? (
                      <EyeOff size={20} color={Colors.textMuted} />
                    ) : (
                      <Eye size={20} color={Colors.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>
                {showRequirements && (
                  <View style={styles.requirementsContainer}>
                    <PasswordRequirement
                      met={passwordValidation.minLength}
                      label="Au moins 8 caractères"
                    />
                    <PasswordRequirement
                      met={passwordValidation.hasUppercase}
                      label="Une lettre majuscule"
                    />
                    <PasswordRequirement
                      met={passwordValidation.hasLowercase}
                      label="Une lettre minuscule"
                    />
                    <PasswordRequirement
                      met={passwordValidation.hasNumber}
                      label="Un chiffre"
                    />
                    <PasswordRequirement
                      met={passwordValidation.hasSpecialChar}
                      label="Un caractère spécial (!@#$...)"
                    />
                  </View>
                )}
              </View>

              <View style={styles.modalInputGroup}>
                <Text style={styles.modalLabel}>
                  Confirmer le nouveau mot de passe
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    confirmNewPassword.length > 0 &&
                      newPassword !== confirmNewPassword &&
                      styles.inputError,
                  ]}
                  value={confirmNewPassword}
                  onChangeText={setConfirmNewPassword}
                  placeholder="Confirmez le nouveau mot de passe"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showNewPassword}
                />
                {confirmNewPassword.length > 0 &&
                  newPassword !== confirmNewPassword && (
                    <Text style={styles.errorText}>
                      Les mots de passe ne correspondent pas
                    </Text>
                  )}
              </View>

              <TouchableOpacity
                style={[
                  styles.changePasswordButton,
                  !canChangePassword && styles.changePasswordButtonDisabled,
                ]}
                onPress={handleChangePassword}
                disabled={!canChangePassword || isChangingPassword}
              >
                <Text style={styles.changePasswordButtonText}>
                  {isChangingPassword
                    ? "Modification..."
                    : "Changer le mot de passe"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  },
  headerTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: 24,
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    borderRadius: 20,
    marginBottom: 24,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    position: "relative",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 50,
  },
  cameraButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: Colors.surface,
  },
  changePhotoButton: {
    marginTop: 10,
    backgroundColor: `${Colors.primary}12`,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  changePhotoButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: "600" as const,
  },
  userName: {
    fontSize: 22,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  userEmail: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.textMuted,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  inputGroup: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  inputLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  labelText: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: Colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  input: {
    fontSize: 16,
    color: Colors.text,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  passwordButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  passwordButtonText: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: "500" as const,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 24,
  },
  saveButtonText: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "600" as const,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  actionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500" as const,
    color: Colors.text,
  },
  adminButton: {
    backgroundColor: `${Colors.primary}12`,
  },
  adminText: {
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  dangerButton: {
    backgroundColor: `${Colors.danger}10`,
  },
  dangerText: {
    color: Colors.danger,
  },
  versionText: {
    textAlign: "center",
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorText: {
    fontSize: 13,
    color: Colors.danger,
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold" as const,
    color: Colors.text,
  },
  modalInputGroup: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
  },
  eyeButton: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  requirementsContainer: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    gap: 8,
  },
  requirementItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  requirementText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  requirementMet: {
    color: Colors.success,
  },
  changePasswordButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  changePasswordButtonDisabled: {
    opacity: 0.5,
  },
  changePasswordButtonText: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "600" as const,
  },
  allergiesContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  noAllergiesContainer: {
    alignItems: "center",
    paddingVertical: 12,
  },
  noAllergiesText: {
    fontSize: 15,
    color: Colors.textMuted,
    marginBottom: 12,
  },
  addAllergiesButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addAllergiesButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: "600" as const,
  },
  allergiesList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  allergyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  allergyChipText: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
  submissionsPanel: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  submissionsToggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  submissionsTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: Colors.text,
  },
  submissionsEmpty: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  submissionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 10,
    gap: 10,
  },
  submissionMeta: {
    flex: 1,
  },
  submissionName: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.text,
  },
  submissionStatus: {
    marginTop: 4,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  submissionLinkButton: {
    backgroundColor: `${Colors.primary}14`,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  submissionLinkText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: "700" as const,
  },
});
