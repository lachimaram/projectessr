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
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  ArrowLeft,
} from "lucide-react-native";
import { Redirect, router } from "expo-router";

import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export default function AdminLoginScreen() {
  const {
    loginAsAdmin,
    isLoading: authLoading,
    isAuthenticated,
    user,
  } = useAuth();
  const [email, setEmail] = useState("admin@allerguide.dz");
  const [password, setPassword] = useState("admin123");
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
      await loginAsAdmin(email, password);
      router.replace("/admin/dashboard");
    } catch (error) {
      Alert.alert(
        "Connexion échouée",
        "Identifiants administrateur invalides. Utilisez : admin@allerguide.dz / admin123",
      );
    } finally {
      setIsLoading(false);
    }
  }, [email, password, loginAsAdmin]);

  if (authLoading) {
    return null;
  }

  if (isAuthenticated) {
    if (user?.role === "admin") {
      return <Redirect href="/admin/dashboard" />;
    }
    return <Redirect href="/(tabs)/scan" />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace("/login")}
      >
        <ArrowLeft size={24} color={Colors.text} />
      </TouchableOpacity>

      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Shield size={48} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Portail Administrateur</Text>
        <Text style={styles.subtitle}>
          Gérer les produits et les soumissions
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
            placeholder="admin@allerguide.dz"
            placeholderTextColor={Colors.textMuted}
            editable={!isLoading}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.inputLabel}>
            <Lock size={18} color={Colors.textMuted} />
            <Text style={styles.labelText}>Mot de passe</Text>
          </View>
          <View style={styles.passwordInputContainer}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              value={password}
              onChangeText={setPassword}
              placeholder="Entrez votre mot de passe"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
              editable={!isLoading}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              disabled={isLoading}
            >
              {showPassword ? (
                <EyeOff size={20} color={Colors.textMuted} />
              ) : (
                <Eye size={20} color={Colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
          onPress={handleLogin}
          disabled={isLoading}
        >
          <Text style={styles.loginButtonText}>
            {isLoading ? "Connexion..." : "Connexion Admin"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.demoInfo}>
        <Text style={styles.demoLabel}>Identifiants de démo :</Text>
        <Text style={styles.demoText}>Email: admin@allerguide.dz</Text>
        <Text style={styles.demoText}>Password: admin123</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  backButton: {
    padding: 8,
    marginBottom: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
    marginTop: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  form: {
    gap: 20,
    marginBottom: 40,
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
    fontWeight: "600",
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: Colors.text,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    backgroundColor: "transparent",
    borderWidth: 0,
    marginRight: 8,
  },
  loginButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "600",
  },
  demoInfo: {
    backgroundColor: Colors.surfaceHighlight,
    borderLeftWidth: 4,
    borderLeftColor: Colors.info,
    padding: 16,
    borderRadius: 8,
  },
  demoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 6,
  },
  demoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
});
