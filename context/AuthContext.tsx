import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
  useMemo,
} from "react";
import { Alert } from "react-native";

import { apiFetch } from "@/api";
import { User, UserRole } from "@/types";
import {
  BackendUser,
  fetchCurrentUser,
  fetchCurrentUserAllergens,
  getUserAvatarUrl,
  updateCurrentUser,
  uploadCurrentUserAvatar,
} from "@/services/userService";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  hasAcceptedDisclaimer: boolean;
  loginAsUser: (email: string, password: string) => Promise<UserRole>;
  loginAsAdmin: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  acceptDisclaimer: () => Promise<void>;
  updateUser: (updates: Partial<User> & { password?: string }) => Promise<void>;
  uploadProfilePhoto: (imageUri: string) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_KEY = "@allergyguard_user";
const AUTH_TOKEN_KEY = "@allergyguard_token";
const ONBOARDING_KEY = "@allergyguard_onboarding";
const DISCLAIMER_KEY = "@allergyguard_disclaimer";

function buildUserProfile(
  profile: Pick<
    BackendUser,
    "id" | "name" | "email" | "role" | "createdAt" | "avatarUrl"
  >,
  allergens: string[],
  hasAcceptedDisclaimer = false,
): User {
  return {
    id: String(profile.id),
    name: profile.name,
    email: profile.email,
    avatarUrl: getUserAvatarUrl(profile),
    role: profile.role,
    allergens,
    hasAcceptedDisclaimer,
    createdAt: new Date(profile.createdAt),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [hasAcceptedDisclaimer, setHasAcceptedDisclaimer] = useState(false);

  const loadStoredData = useCallback(async () => {
    try {
      const [userData, tokenData, disclaimerData] = await Promise.all([
        AsyncStorage.getItem(USER_KEY),
        AsyncStorage.getItem(AUTH_TOKEN_KEY),
        AsyncStorage.getItem(DISCLAIMER_KEY),
      ]);

      const cachedUser = userData ? (JSON.parse(userData) as User) : null;

      if (tokenData) {
        setToken(tokenData);
      }
      // Onboarding is intentionally NOT restored — guide shows every app open
      if (disclaimerData) {
        setHasAcceptedDisclaimer(JSON.parse(disclaimerData) as boolean);
      }

      if (tokenData) {
        try {
          const profile = await fetchCurrentUser();
          const allergenEntries = await fetchCurrentUserAllergens();
          const allergens = allergenEntries.map((e) => e.name);
          const loggedUser = buildUserProfile(
            profile,
            allergens,
            disclaimerData !== null ? JSON.parse(disclaimerData) : false,
          );
          setUser(loggedUser);
          await AsyncStorage.setItem(USER_KEY, JSON.stringify(loggedUser));
        } catch (error) {
          console.warn("Unable to restore authenticated session:", error);
          setToken(null);
          await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
          if (cachedUser) {
            setUser(cachedUser);
          }
        }
      } else if (cachedUser) {
        setUser(cachedUser);
      }
    } catch (error) {
      console.error("Error loading auth data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStoredData();
  }, [loadStoredData]);

  const updateUser = useCallback(
    async (updates: Partial<User> & { password?: string }) => {
      const updatedProfile = await updateCurrentUser({
        name: updates.name,
        email: updates.email,
        avatarUrl: updates.avatarUrl,
        password: updates.password,
      });

      setUser((prev) => {
        if (!prev) return null;
        const updated = {
          ...prev,
          ...updates,
          name: updatedProfile.name,
          email: updatedProfile.email,
          avatarUrl: getUserAvatarUrl(updatedProfile) ?? prev.avatarUrl,
          role: updatedProfile.role,
        };
        void AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    [],
  );

  const loginAsUser = useCallback(
    async (email: string, password: string): Promise<UserRole> => {
      const data = await apiFetch<{
        token: string;
        user: { id: string; name: string; email: string; createdAt: string };
      }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      setToken(data.token);
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, data.token);

      const profile = await fetchCurrentUser();
      const allergenEntries = await fetchCurrentUserAllergens();
      const allergens = allergenEntries.map((e) => e.name);
      const loggedUser = buildUserProfile(profile, allergens, false);

      setUser(loggedUser);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(loggedUser));
      return profile.role as UserRole;
    },
    [],
  );

  const loginAsAdmin = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{
      token: string;
      user: { role?: UserRole };
    }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });

    setToken(data.token);
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, data.token);

    const profile = await fetchCurrentUser();
    if (profile.role !== "admin") {
      setToken(null);
      await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
      throw new Error("Access reserved for admins");
    }

    const adminUser = buildUserProfile(profile, [], true);
    setUser(adminUser);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(adminUser));
  }, []);

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const data = await apiFetch<{
        token: string;
        user: { id: string; name: string; email: string; createdAt: string };
      }>("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });

      setToken(data.token);
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, data.token);

      const profile = await fetchCurrentUser();
      const allergenEntries = await fetchCurrentUserAllergens();
      const allergens = allergenEntries.map((e) => e.name);

      const newUser = buildUserProfile(profile, allergens, false);

      // Ensure a freshly registered user must accept the disclaimer.
      setHasAcceptedDisclaimer(false);
      await AsyncStorage.removeItem(DISCLAIMER_KEY);

      setUser(newUser);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(newUser));
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch (error) {
      console.warn("Failed to logout from backend:", error);
      Alert.alert(
        "Warning",
        "Failed to logout from server, but local data cleared.",
      );
    }
    setUser(null);
    setToken(null);
    await AsyncStorage.multiRemove([USER_KEY, AUTH_TOKEN_KEY]);
  }, []);

  const deleteAccount = useCallback(async () => {
    try {
      await apiFetch("/users/me", { method: "DELETE" });
      setUser(null);
      setToken(null);
      await AsyncStorage.multiRemove([
        USER_KEY,
        AUTH_TOKEN_KEY,
        ONBOARDING_KEY,
        DISCLAIMER_KEY,
      ]);
      Alert.alert("Success", "Account deleted successfully.");
    } catch (error) {
      console.warn("Failed to delete account from backend:", error);
      Alert.alert(
        "Error",
        "Failed to delete account from server. Please try again.",
      );
    }
  }, []);

  const completeOnboarding = useCallback(async () => {
    setHasCompletedOnboarding(true);
    await AsyncStorage.setItem(ONBOARDING_KEY, JSON.stringify(true));
  }, []);

  const acceptDisclaimer = useCallback(async () => {
    setHasAcceptedDisclaimer(true);
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, hasAcceptedDisclaimer: true };
      void AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
      return updated;
    });
    await AsyncStorage.setItem(DISCLAIMER_KEY, JSON.stringify(true));
  }, []);

  const uploadProfilePhoto = useCallback(async (imageUri: string) => {
    const updatedProfile = await uploadCurrentUserAvatar(imageUri);

    setUser((prev) => {
      if (!prev) return null;
      const updated = {
        ...prev,
        avatarUrl: getUserAvatarUrl(updatedProfile),
      };
      void AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const changePassword = useCallback(
    async (_currentPassword: string, _newPassword: string) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    },
    [],
  );

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user && !!token,
      hasCompletedOnboarding,
      hasAcceptedDisclaimer,
      loginAsUser,
      loginAsAdmin,
      signup,
      logout,
      deleteAccount,
      completeOnboarding,
      acceptDisclaimer,
      updateUser,
      uploadProfilePhoto,
      changePassword,
    }),
    [
      user,
      token,
      isLoading,
      hasCompletedOnboarding,
      hasAcceptedDisclaimer,
      loginAsUser,
      loginAsAdmin,
      signup,
      logout,
      deleteAccount,
      completeOnboarding,
      acceptDisclaimer,
      updateUser,
      uploadProfilePhoto,
      changePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
