import type { ChallengeDefinition, DailySleepRecord, Locale, MusicPreset, PersistedAppState, SocialAppId } from "./types";

export const STORAGE_KEY = "snooze_routine_state_v3";

const VALID_LOCALES = new Set<Locale>(["id", "en", "zh", "es", "ja"]);
const VALID_APPS = new Set<SocialAppId>(["tiktok", "instagram", "youtube", "x", "threads", "facebook"]);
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

export function createInitialAppState(): PersistedAppState {
  return {
    version: 3,
    onboardingCompleted: false,
    locale: "id",
    settings: {
      bedtimeStart: "23:00",
      bedtimeEnd: "06:00",
      unlockGrantMinutes: 10,
      lockedApps: ["tiktok", "instagram", "youtube", "x"],
      notificationsEnabled: false,
      autoStartMusicOnLock: true,
      defaultSleepTimerMinutes: 30,
    },
    currentStreak: 0,
    bestStreak: 0,
    bolosCount: 0,
    totalSavedMinutes: 0,
    musicPresets: DEFAULT_MUSIC_PRESETS,
    selectedMusicId: "preset-synth-piano",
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

export function loadAppState(): PersistedAppState {
  if (typeof window === "undefined") {
    return createInitialAppState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const defaults = createInitialAppState();

    const safeLocale: Locale = typeof parsed.locale === "string" && VALID_LOCALES.has(parsed.locale as Locale) ? (parsed.locale as Locale) : defaults.locale;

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
  } catch {
    return createInitialAppState();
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

export function getRequiredChallengeCount(bolosCount: number): 3 | 4 | 5 {
  if (bolosCount <= 0) return 3;
  if (bolosCount === 1) return 4;
  return 5;
}

export function getActiveChallengeSequence(bolosCount: number): ChallengeDefinition[] {
  const count = getRequiredChallengeCount(bolosCount);
  const extraSeconds = Math.min(bolosCount * 10, 30);

  const all: ChallengeDefinition[] = [
    { id: "typing_oath", code: "CH-01", durationSeconds: 0 },
    { id: "camera_pose", code: "CH-02", durationSeconds: 30 + extraSeconds },
    { id: "mic_humming", code: "CH-03", durationSeconds: 30 + extraSeconds },
    { id: "orbit_object", code: "CH-04", durationSeconds: 25 + extraSeconds },
    { id: "camera_sway", code: "CH-05", durationSeconds: 35 + extraSeconds },
  ];

  return all.slice(0, count);
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 23 * 60;
  return h * 60 + m;
}

export function isTimeInBedtimeWindow(nowMinutes: number, bedtimeStart: string, bedtimeEnd: string): boolean {
  const start = parseHHMMToMinutes(bedtimeStart);
  const end = parseHHMMToMinutes(bedtimeEnd);
  if (start === end) return true;
  if (start < end) {
    return nowMinutes >= start && nowMinutes < end;
  }
  return nowMinutes >= start || nowMinutes < end;
}

export function getMinutesUntilBedtime(nowMinutes: number, bedtimeStart: string): number {
  const start = parseHHMMToMinutes(bedtimeStart);
  if (nowMinutes <= start) {
    return start - nowMinutes;
  }
  return 24 * 60 - nowMinutes + start;
}

export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface DaySlotSummary {
  dateKey: string;
  weekdayShort: string;
  record: DailySleepRecord | null;
}

export function buildLast7DaysSlots(records: DailySleepRecord[], referenceTimestamp: number, locale: Locale): DaySlotSummary[] {
  const baseDate = referenceTimestamp > 0 ? new Date(referenceTimestamp) : new Date(2026, 11, 7);
  const recordMap = new Map(records.map((r) => [r.date, r]));
  const intlLocale = locale === "zh" ? "zh-CN" : locale === "ja" ? "ja-JP" : locale === "es" ? "es-ES" : locale === "en" ? "en-US" : "id-ID";
  const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: "short" });

  const slots: DaySlotSummary[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - offset);
    const key = formatLocalDateKey(d);
    slots.push({
      dateKey: key,
      weekdayShort: fmt.format(d),
      record: recordMap.get(key) ?? null,
    });
  }
  return slots;
}
