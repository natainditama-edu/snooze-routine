import { cookies, headers } from "next/headers";
import type { Locale, MusicPreset, NavTab, PersistedAppState, SocialAppId } from "../types";
import { DEVICE_COOKIE_NAME, isCloudStorageConfigured, isValidDeviceId, readCloudDeviceSnapshot } from "../storage/cloud-store";
import { LOCALE_COOKIE_NAME, resolveSupportedLocale } from "../utils/locale-detection";
import { DEFAULT_LOCKED_APPS } from "../utils/social-apps";
import { DEFAULT_MUSIC_PRESETS } from "../utils/state-storage";
import { getServerConfiguredKeys } from "./token-rotator";

export interface ServerBootstrapData {
  initialLocale: Locale;
  initialTab: NavTab;
  serverKeysCount: number;
  aiValidationReady: boolean;
  defaultMusicPresets: MusicPreset[];
  defaultLockedApps: SocialAppId[];
  cloudSyncReady: boolean;
  hasDeviceCookie: boolean;
  initialSyncCode: string | null;
  initialCloudUpdatedAt: number | null;
  initialCloudState: PersistedAppState | null;
  serverNowTimestamp: number;
}

const VALID_NAV_TABS = new Set<NavTab>(["sleep", "stats", "settings"]);

export function resolveInitialTab(rawTab?: string | string[] | null): NavTab {
  const candidate = Array.isArray(rawTab) ? rawTab[0] : rawTab;
  if (candidate && VALID_NAV_TABS.has(candidate as NavTab)) {
    return candidate as NavTab;
  }

  return "sleep";
}

export async function resolveRequestLocale(): Promise<Locale> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value ?? null;
  const acceptLanguage = headerStore.get("accept-language");

  return resolveSupportedLocale(cookieLocale, acceptLanguage, "id");
}

export async function fetchServerBootstrap(rawTab?: string | string[] | null): Promise<ServerBootstrapData> {
  const [initialLocale, cookieStore] = await Promise.all([resolveRequestLocale(), cookies()]);
  const initialTab = resolveInitialTab(rawTab);
  const configuredKeys = getServerConfiguredKeys();
  const cloudSyncReady = isCloudStorageConfigured();

  const rawDeviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value ?? null;
  const hasDeviceCookie = isValidDeviceId(rawDeviceId);
  let initialSyncCode: string | null = null;
  let initialCloudUpdatedAt: number | null = null;
  let initialCloudState: PersistedAppState | null = null;

  if (cloudSyncReady && hasDeviceCookie && rawDeviceId) {
    const snapshot = await readCloudDeviceSnapshot(rawDeviceId);
    initialSyncCode = snapshot.syncCode;
    initialCloudUpdatedAt = snapshot.updatedAt;
    initialCloudState = snapshot.state;
  }

  return {
    initialLocale: initialCloudState?.locale ?? initialLocale,
    initialTab,
    serverKeysCount: configuredKeys.length,
    aiValidationReady: configuredKeys.length > 0,
    defaultMusicPresets: DEFAULT_MUSIC_PRESETS,
    defaultLockedApps: DEFAULT_LOCKED_APPS,
    cloudSyncReady,
    hasDeviceCookie,
    initialSyncCode,
    initialCloudUpdatedAt,
    initialCloudState,
    serverNowTimestamp: Date.now(),
  };
}
