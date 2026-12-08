import type { Locale, MusicPreset, PersistedAppState, SocialAppId } from "../types";
import { isValidLocale } from "./locale-detection";
import { ALL_SOCIAL_APPS, DEFAULT_LOCKED_APPS } from "./social-apps";

export const STORAGE_KEY = "snooze_routine_state_v3";

const VALID_APPS = new Set<SocialAppId>(ALL_SOCIAL_APPS);
const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const DEFAULT_MUSIC_PRESETS: MusicPreset[] = [
  {
    id: "preset-synth-piano",
    title: "Midnight Mellow Chords",
    platform: "builtin",
    kind: "track",
    url: "builtin://midnight-piano",
    synthId: "midnight-piano",
    defaultDurationMinutes: 30,
  },
  {
    id: "preset-synth-rain",
    title: "Velvet Rain Pad",
    platform: "builtin",
    kind: "track",
    url: "builtin://velvet-rain",
    synthId: "velvet-rain",
    defaultDurationMinutes: 45,
  },
  {
    id: "preset-spotify-lofi",
    title: "Peaceful Piano",
    platform: "spotify",
    kind: "playlist",
    url: "https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO",
    defaultDurationMinutes: 30,
  },
  {
    id: "preset-ytmusic-mellow",
    title: "Mellow Lo-Fi Night",
    platform: "ytmusic",
    kind: "track",
    url: "https://music.youtube.com/watch?v=N2m4RFhCqKg",
    defaultDurationMinutes: 30,
  },
  {
    id: "preset-apple-sleep",
    title: "Pure Ambient Sleep",
    platform: "applemusic",
    kind: "playlist",
    url: "https://music.apple.com/us/album/432-hz-deep-sleep/1668120551",
    defaultDurationMinutes: 45,
  },
];

export interface InitialStateSeed {
  initialLocale?: Locale;
  defaultMusicPresets?: MusicPreset[];
  defaultLockedApps?: SocialAppId[];
}

export function createInitialAppState(seed: InitialStateSeed = {}): PersistedAppState {
  const presets = seed.defaultMusicPresets && seed.defaultMusicPresets.length > 0 ? seed.defaultMusicPresets : DEFAULT_MUSIC_PRESETS;
  const lockedApps = seed.defaultLockedApps && seed.defaultLockedApps.length > 0 ? seed.defaultLockedApps : DEFAULT_LOCKED_APPS;

  return {
    version: 3,
    onboardingCompleted: false,
    locale: seed.initialLocale ?? "id",
    settings: {
      bedtimeStart: "23:00",
      bedtimeEnd: "06:00",
      unlockGrantMinutes: 10,
      lockedApps,
      notificationsEnabled: false,
      autoStartMusicOnLock: true,
      defaultSleepTimerMinutes: 30,
    },
    currentStreak: 0,
    bestStreak: 0,
    bolosCount: 0,
    totalSavedMinutes: 0,
    musicPresets: presets,
    selectedMusicId: presets[0]?.id ?? "preset-synth-piano",
    brainDumpItems: [],
    dailyRecords: [],
    sessionLogs: [],
    isLockActive: false,
    unlockedUntilTimestamp: null,
  };
}

function sanitizeNonNegInt(val: unknown, fallback = 0, max = 100_000): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(max, Math.floor(val)));
}

export function sanitizePersistedAppState(raw: unknown, seed: InitialStateSeed = {}): PersistedAppState {
  const defaults = createInitialAppState(seed);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return defaults;
  }

  const parsed = raw as Partial<PersistedAppState>;
  const safeLocale: Locale = isValidLocale(parsed.locale) ? parsed.locale : defaults.locale;
  const rawSettings: Partial<PersistedAppState["settings"]> = parsed.settings ?? {};
  const safeLockedApps = Array.isArray(rawSettings.lockedApps) ? rawSettings.lockedApps.filter((a): a is SocialAppId => VALID_APPS.has(a as SocialAppId)) : [];

  return {
    version: 3,
    onboardingCompleted: Boolean(parsed.onboardingCompleted),
    locale: safeLocale,
    settings: {
      bedtimeStart: typeof rawSettings.bedtimeStart === "string" && TIME_HHMM_RE.test(rawSettings.bedtimeStart) ? rawSettings.bedtimeStart : defaults.settings.bedtimeStart,
      bedtimeEnd: typeof rawSettings.bedtimeEnd === "string" && TIME_HHMM_RE.test(rawSettings.bedtimeEnd) ? rawSettings.bedtimeEnd : defaults.settings.bedtimeEnd,
      unlockGrantMinutes: [5, 10, 15, 20].includes(Number(rawSettings.unlockGrantMinutes)) ? Number(rawSettings.unlockGrantMinutes) : defaults.settings.unlockGrantMinutes,
      lockedApps: safeLockedApps.length > 0 ? safeLockedApps : defaults.settings.lockedApps,
      notificationsEnabled: Boolean(rawSettings.notificationsEnabled),
      autoStartMusicOnLock: typeof rawSettings.autoStartMusicOnLock === "boolean" ? rawSettings.autoStartMusicOnLock : defaults.settings.autoStartMusicOnLock,
      defaultSleepTimerMinutes: sanitizeNonNegInt(rawSettings.defaultSleepTimerMinutes, defaults.settings.defaultSleepTimerMinutes, 240) || 30,
    },
    currentStreak: sanitizeNonNegInt(parsed.currentStreak, 0, 3650),
    bestStreak: sanitizeNonNegInt(parsed.bestStreak, 0, 3650),
    bolosCount: sanitizeNonNegInt(parsed.bolosCount, 0, 10_000),
    totalSavedMinutes: sanitizeNonNegInt(parsed.totalSavedMinutes, 0, 1_000_000),
    musicPresets:
      Array.isArray(parsed.musicPresets) && parsed.musicPresets.length > 0
        ? parsed.musicPresets.slice(0, 30).map((item) => {
            if (item.id === "preset-ytmusic-mellow" && item.url.includes("jfKfPfyJRdk")) {
              return {
                ...item,
                url: "https://music.youtube.com/watch?v=N2m4RFhCqKg",
              };
            }
            if (item.id === "preset-apple-sleep" && (item.url.includes("pl.0ef59752c0cd457dbf1391f08bd0a916") || item.url.includes("/id/album/432-hz-deep-sleep/1668120551"))) {
              return {
                ...item,
                title: "Pure Ambient Sleep",
                url: "https://music.apple.com/us/album/432-hz-deep-sleep/1668120551",
              };
            }
            return item;
          })
        : defaults.musicPresets,
    selectedMusicId: typeof parsed.selectedMusicId === "string" ? parsed.selectedMusicId.slice(0, 80) : defaults.selectedMusicId,
    brainDumpItems: Array.isArray(parsed.brainDumpItems) ? parsed.brainDumpItems.slice(0, 100) : [],
    dailyRecords: Array.isArray(parsed.dailyRecords) ? parsed.dailyRecords.slice(-60) : [],
    sessionLogs: Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs.slice(0, 50) : [],
    isLockActive: Boolean(parsed.isLockActive),
    unlockedUntilTimestamp: typeof parsed.unlockedUntilTimestamp === "number" && Number.isFinite(parsed.unlockedUntilTimestamp) ? parsed.unlockedUntilTimestamp : null,
  };
}

export function loadAppState(seed: InitialStateSeed = {}): PersistedAppState {
  if (typeof window === "undefined") {
    return createInitialAppState(seed);
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState(seed);

    return sanitizePersistedAppState(JSON.parse(raw), seed);
  } catch {
    return createInitialAppState(seed);
  }
}

export function saveAppState(state: PersistedAppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage quota failure
  }
}
