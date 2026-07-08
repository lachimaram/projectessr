import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { NativeModules, Platform } from "react-native";

const BACKEND_PORT = 3000;
const API_BASE_STORAGE_KEY = "@allergyguard_api_base_url";

function normalizeBackendUrl(value?: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (!url.port) {
      url.port = String(BACKEND_PORT);
    }

    return `${url.protocol}//${url.host}`;
  } catch {
    return undefined;
  }
}

function getMetroHost(): string | undefined {
  const scriptURL = NativeModules.SourceCode?.scriptURL;
  if (!scriptURL) {
    return undefined;
  }

  try {
    return new URL(scriptURL).hostname;
  } catch {
    return undefined;
  }
}

function getExpoHostUri(): string | undefined {
  const expoConfig = Constants.expoConfig as { hostUri?: string } | null;
  const hostUri = expoConfig?.hostUri;

  if (!hostUri) {
    return undefined;
  }

  return hostUri.split(":")[0];
}

function buildApiBaseCandidates(): string[] {
  const configuredBackend = normalizeBackendUrl(
    Constants.expoConfig?.extra?.backendUrl,
  );

  const orderedHosts: string[] = [];
  const seenHosts = new Set<string>();
  const pushHost = (host?: string) => {
    if (!host || seenHosts.has(host)) {
      return;
    }

    seenHosts.add(host);
    orderedHosts.push(host);
  };

  const metroHost = getMetroHost();
  if (metroHost) {
    pushHost(`http://${metroHost}:${BACKEND_PORT}`);
  }

  const expoHost = getExpoHostUri();
  if (expoHost) {
    pushHost(`http://${expoHost}:${BACKEND_PORT}`);
  }

  if (configuredBackend) {
    pushHost(configuredBackend);
  }

  // Android emulators resolve the development machine via special loopback hosts.
  if (Platform.OS === "android") {
    pushHost(`http://10.0.2.2:${BACKEND_PORT}`);
    pushHost(`http://10.0.3.2:${BACKEND_PORT}`);
  }

  pushHost(`http://127.0.0.1:${BACKEND_PORT}`);
  pushHost(`http://localhost:${BACKEND_PORT}`);
  pushHost(`http://192.168.56.1:${BACKEND_PORT}`);

  return orderedHosts.map((host) => `${host}/api`);
}

const API_BASE_CANDIDATES = buildApiBaseCandidates();
let activeApiBaseUrl =
  API_BASE_CANDIDATES[0] ?? `http://127.0.0.1:${BACKEND_PORT}/api`;
let hasLoadedPersistedApiBase = false;

export let API_BASE_URL = activeApiBaseUrl;
export let ASSET_BASE_URL = activeApiBaseUrl.replace(/\/api$/, "");

function setActiveApiBaseUrl(newBaseUrl: string) {
  if (!newBaseUrl || newBaseUrl === activeApiBaseUrl) {
    return;
  }

  activeApiBaseUrl = newBaseUrl;
  API_BASE_URL = newBaseUrl;
  ASSET_BASE_URL = newBaseUrl.replace(/\/api$/, "");
  AsyncStorage.setItem(API_BASE_STORAGE_KEY, newBaseUrl).catch(() => {
    // Ignore persistence failures; networking still works with in-memory host.
  });
  console.log("[API] Active backend set to:", ASSET_BASE_URL);
}

async function getActiveApiBaseUrl(): Promise<string> {
  if (!hasLoadedPersistedApiBase) {
    hasLoadedPersistedApiBase = true;
    const persistedBaseUrl = await AsyncStorage.getItem(API_BASE_STORAGE_KEY);
    if (persistedBaseUrl) {
      setActiveApiBaseUrl(persistedBaseUrl);
    }
  }

  return activeApiBaseUrl;
}

function isPublicRoute(path: string, method: string) {
  if (
    method === "GET" &&
    (path.startsWith("/allergens") ||
      path.startsWith("/products") ||
      path.startsWith("/categories") ||
      path === "/health")
  ) {
    return true;
  }

  if (
    method === "POST" &&
    (path === "/auth/login" || path === "/auth/register")
  ) {
    return true;
  }

  return false;
}

function shouldTryFallback(
  error: unknown,
  hasToken: boolean,
  path: string,
  method: string,
) {
  if (error instanceof TypeError) {
    return true;
  }

  if (!(error instanceof Error)) {
    return false;
  }

  const errorMessage = error.message.toLowerCase();
  const isTokenMismatch =
    (errorMessage.includes("token manquant") ||
      errorMessage.includes("token invalide") ||
      errorMessage.includes("token expir")) &&
    !hasToken &&
    isPublicRoute(path, method);
  const isWrongRoute = errorMessage.includes("route not found");

  return isTokenMismatch || isWrongRoute;
}

console.log("[API] Backend candidates:", API_BASE_CANDIDATES);
console.log("[API] Initial backend:", ASSET_BASE_URL);

export function resolveUploadUrl(path?: string | null): string | undefined {
  if (!path) {
    return undefined;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${ASSET_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

const AUTH_TOKEN_KEY = "@allergyguard_token";

type ApiRequestInit = Omit<RequestInit, "body"> & {
  body?: unknown;
};

async function parseJson(response: Response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

async function requestWithTimeout<T>(
  url: string,
  init: RequestInit,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    clearTimeout(timeoutId);
    const data = await parseJson(response);

    if (!response.ok) {
      const errorMessage =
        data?.message || data?.error || response.statusText || "Request failed";
      throw new Error(errorMessage);
    }

    return data as T;
  } catch (error) {
    clearTimeout(timeoutId);

    // Handle abort errors (timeout or manual abort)
    // Check both name and message properties since DOMException is not available in React Native
    if (
      error instanceof Error &&
      (error.name === "AbortError" ||
        error.message === "Request timed out or aborted")
    ) {
      throw new TypeError("Request timed out or aborted");
    }

    throw error;
  }
}

async function performApiRequest<T>(
  baseUrl: string,
  path: string,
  options: ApiRequestInit,
  allowFallback: boolean,
): Promise<T> {
  const url = `${baseUrl}${path}`;
  const { body: requestBody, headers: requestHeaders, ...rest } = options;

  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  const isFormData = requestBody instanceof FormData;
  const method = (rest.method ?? "GET").toUpperCase();
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(requestHeaders ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let body = requestBody as BodyInit | undefined;
  if (requestBody && typeof requestBody !== "string" && !isFormData) {
    body = JSON.stringify(requestBody);
  }

  try {
    const data = await requestWithTimeout<T>(url, {
      ...rest,
      headers,
      body,
    });

    if (baseUrl !== activeApiBaseUrl) {
      setActiveApiBaseUrl(baseUrl);
    }

    return data;
  } catch (error) {
    if (
      allowFallback &&
      shouldTryFallback(error, Boolean(token), path, method)
    ) {
      for (const fallbackBaseUrl of API_BASE_CANDIDATES) {
        if (fallbackBaseUrl === baseUrl) {
          continue;
        }

        try {
          console.warn(
            `[API] Request failed at ${url}. Retrying with fallback backend URL ${fallbackBaseUrl}${path}`,
          );
          const fallbackData = await performApiRequest<T>(
            fallbackBaseUrl,
            path,
            options,
            false,
          );
          setActiveApiBaseUrl(fallbackBaseUrl);
          return fallbackData;
        } catch (fallbackError) {
          if (!shouldTryFallback(fallbackError, Boolean(token), path, method)) {
            throw fallbackError;
          }
        }
      }
    }

    if (error instanceof TypeError) {
      console.error(`[API] Network error at ${url}:`, error.message);
      throw new Error(`Network error: ${error.message}`);
    }

    throw error;
  }
}

export async function apiFetch<T>(path: string, options: ApiRequestInit = {}) {
  const baseUrl = await getActiveApiBaseUrl();
  return performApiRequest<T>(baseUrl, path, options, true);
}
