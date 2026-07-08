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
} from "react-native";
import { Mail, Lock, Eye, EyeOff, Shield } from "lucide-react-native";
import { Redirect, router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export default function LoginScreen() {
  const {
    loginAsUser,
    isLoading: authLoading,
    hasCompletedOnboarding,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isEmailValid = useMemo(
    () => email.length === 0 || validateEmail(email),
    [email],
  );

  const handleLogin = useCallback(async () => {
    if (!email || !password) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs");
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert("Erreur", "Veuillez entrer une adresse e-mail valide");
      return;
    }

    setIsLoading(true);
    try {
      await loginAsUser(email, password);
      router.replace("/disclaimer");
    } catch {
      Alert.alert("Connexion échouée", "E-mail ou mot de passe invalide");
    } finally {
      setIsLoading(false);
    }
  }, [email, password, loginAsUser]);

  if (authLoading) {
    return null;
  }

  if (!hasCompletedOnboarding) {
    return <Redirect href={"/onboarding" as any} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Shield size={48} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Bienvenue</Text>
        <Text style={styles.subtitle}>
          Connectez-vous pour continuer à scanner
        </Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <Mail size={18} color={Colors.textMuted} />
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
            autoComplete="email"
          />
          {!isEmailValid && (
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
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              placeholder="Entrez votre mot de passe"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
              autoComplete="password"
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
        </View>

        <TouchableOpacity style={styles.forgotPassword}>
          <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
          onPress={handleLogin}
          disabled={isLoading}
        >
          <Text style={styles.loginButtonText}>
            {isLoading ? "Connexion..." : "Se connecter"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Vous n'avez pas de compte ?</Text>
        <TouchableOpacity onPress={() => router.push("/signup" as any)}>
          <Text style={styles.signupText}>Créer un compte</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: "center",
    paddingTop: 80,
    paddingBottom: 40,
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
  forgotPassword: {
    alignSelf: "flex-end",
  },
  forgotText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500" as const,
  },
  loginButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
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
    paddingBottom: 40,
  },
  footerText: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  signupText: {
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
});
