import { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  Check,
  X,
} from "lucide-react-native";
import { Redirect, router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useAllergens } from "@/context/AllergenContext";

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

export default function SignupScreen() {
  const {
    signup,
    isLoading: authLoading,
    isAuthenticated,
    hasCompletedOnboarding,
    hasAcceptedDisclaimer,
  } = useAuth();
  const { hasCompletedAllergenSetup } = useAllergens();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);

  const passwordValidation = useMemo(
    () => validatePassword(password),
    [password],
  );
  const isPasswordValid = useMemo(
    () => Object.values(passwordValidation).every(Boolean),
    [passwordValidation],
  );
  const isEmailValid = useMemo(() => validateEmail(email), [email]);

  const handleSignup = useCallback(async () => {
    if (!name || !email || !password) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs");
      return;
    }

    if (!isEmailValid) {
      Alert.alert("Erreur", "Veuillez entrer une adresse e-mail valide");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Erreur", "Les mots de passe ne correspondent pas");
      return;
    }

    if (!isPasswordValid) {
      Alert.alert("Erreur", "Le mot de passe ne remplit pas tous les critères");
      return;
    }

    setIsLoading(true);
    try {
      await signup(name, email, password);
      router.replace("/disclaimer");
    } catch {
      Alert.alert("Inscription échouée", "Impossible de créer le compte");
    } finally {
      setIsLoading(false);
    }
  }, [
    name,
    email,
    password,
    confirmPassword,
    signup,
    isEmailValid,
    isPasswordValid,
  ]);

  if (authLoading) {
    return null;
  }

  if (!hasCompletedOnboarding) {
    return <Redirect href={"/onboarding" as any} />;
  }

  if (isAuthenticated) {
    if (!hasAcceptedDisclaimer) {
      return <Redirect href={"/disclaimer" as any} />;
    }
    if (!hasCompletedAllergenSetup) {
      return <Redirect href={"/selectAllergies" as any} />;
    }
    return <Redirect href={"/scan" as any} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Shield size={48} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.subtitle}>
            Rejoignez AllergyGuard pour rester en sécurité
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <View style={styles.inputLabel}>
              <User size={18} color={Colors.textMuted} />
              <Text style={styles.labelText}>Nom complet</Text>
            </View>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Entrez votre nom complet"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputLabel}>
              <Mail size={18} color={Colors.textMuted} />
              <Text style={styles.labelText}>E-mail</Text>
            </View>
            <TextInput
              style={[
                styles.input,
                email.length > 0 && !isEmailValid && styles.inputError,
              ]}
              value={email}
              onChangeText={setEmail}
              placeholder="Entrez votre e-mail"
              placeholderTextColor={Colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            {email.length > 0 && !isEmailValid && (
              <Text style={styles.errorText}>
                Veuillez entrer une adresse e-mail valide
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.inputLabel}>
              <Lock size={18} color={Colors.textMuted} />
              <Text style={styles.labelText}>Mot de passe</Text>
            </View>
            <View
              style={[
                styles.passwordContainer,
                showRequirements && styles.passwordContainerActive,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (!showRequirements) setShowRequirements(true);
                }}
                onFocus={() => setShowRequirements(true)}
                placeholder="Créez un mot de passe"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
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

          <View style={styles.inputGroup}>
            <View style={styles.inputLabel}>
              <Lock size={18} color={Colors.textMuted} />
              <Text style={styles.labelText}>Confirmer le mot de passe</Text>
            </View>
            <TextInput
              style={[
                styles.input,
                confirmPassword.length > 0 &&
                  password !== confirmPassword &&
                  styles.inputError,
              ]}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirmez votre mot de passe"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
            />
            {confirmPassword.length > 0 && password !== confirmPassword && (
              <Text style={styles.errorText}>
                Les mots de passe ne correspondent pas
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.signupButton,
              isLoading && styles.signupButtonDisabled,
            ]}
            onPress={handleSignup}
            disabled={isLoading}
          >
            <Text style={styles.signupButtonText}>
              {isLoading ? "Création en cours..." : "Créer un compte"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Vous avez déjà un compte ?</Text>
          <TouchableOpacity onPress={() => router.push("/login")}>
            <Text style={styles.loginText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 32,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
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
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  labelText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.surface,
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
    backgroundColor: Colors.surface,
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
  signupButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  signupButtonDisabled: {
    opacity: 0.7,
  },
  signupButtonText: {
    color: Colors.surface,
    fontSize: 17,
    fontWeight: "600" as const,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 32,
  },
  footerText: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  loginText: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: "600" as const,
  },
  inputError: {
    borderColor: Colors.danger,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
    color: Colors.danger,
    marginTop: 4,
  },
  passwordContainerActive: {
    borderColor: Colors.primary,
  },
  requirementsContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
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
});
