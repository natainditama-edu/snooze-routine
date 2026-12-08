export type Locale = "id" | "en" | "zh" | "es" | "ja";

export type NavTab = "sleep" | "stats" | "settings";

export type SocialAppId = "tiktok" | "instagram" | "youtube" | "x" | "threads" | "facebook" | "reddit" | "snapchat" | "pinterest" | "twitch" | "whatsapp" | "telegram" | "discord" | "line";

export type MusicPlatform = "builtin" | "spotify" | "ytmusic" | "youtube" | "applemusic" | "soundcloud" | "audio";

export type BuiltinSynthId = "midnight-piano" | "velvet-rain" | "deep-violet";

export interface MusicPreset {
  id: string;
  title: string;
  platform: MusicPlatform;
  kind: "track" | "playlist";
  url: string;
  synthId?: BuiltinSynthId;
  defaultDurationMinutes: number;
}

export type BrainDumpCategory = "campus" | "work" | "tomorrow" | "personal";

export interface BrainDumpItem {
  id: string;
  code: string;
  text: string;
  category: BrainDumpCategory;
  done: boolean;
  createdAt: string;
}

export type ChallengeEngineMode = "typing" | "pose" | "mic" | "object" | "sway";

export type ChallengeType =
  | "typing_oath"
  | "sleep_apology"
  | "sleep_haiku"
  | "camera_pose"
  | "sleepy_salute"
  | "yawn_freeze"
  | "mic_humming"
  | "whisper_pledge"
  | "slow_exhale"
  | "orbit_object"
  | "charger_proof"
  | "dark_ceiling"
  | "camera_sway"
  | "slow_head_nod"
  | "gentle_wave";

export interface ChallengeDefinition {
  id: ChallengeType;
  code: string;
  mode: ChallengeEngineMode;
  durationSeconds: number;
}

export type SessionLogKind = "sleep_on_time" | "challenge_aborted_saved" | "emergency_unlock" | "escape_violation" | "music_completed";

export interface SessionLogEntry {
  id: string;
  code: string;
  kind: SessionLogKind;
  timestamp: string;
  detail: string;
}

export interface DailySleepRecord {
  date: string;
  onTime: boolean;
  bolosCount: number;
  savedMinutes: number;
}

export interface AppSettings {
  bedtimeStart: string;
  bedtimeEnd: string;
  unlockGrantMinutes: number;
  lockedApps: SocialAppId[];
  notificationsEnabled: boolean;
  autoStartMusicOnLock: boolean;
  defaultSleepTimerMinutes: number;
}

export interface PersistedAppState {
  version: number;
  onboardingCompleted: boolean;
  locale: Locale;
  settings: AppSettings;
  currentStreak: number;
  bestStreak: number;
  bolosCount: number;
  totalSavedMinutes: number;
  musicPresets: MusicPreset[];
  selectedMusicId: string;
  brainDumpItems: BrainDumpItem[];
  dailyRecords: DailySleepRecord[];
  sessionLogs: SessionLogEntry[];
  isLockActive: boolean;
  unlockedUntilTimestamp: number | null;
}

export interface AIValidationRequest {
  challengeType: ChallengeType;
  locale: Locale;
  targetPrompt?: string;
  userText?: string;
  imageBase64?: string;
  secondaryImageBase64?: string;
  audioBase64?: string;
  audioMimeType?: string;
  sensorMetrics?: {
    durationCompleted: number;
    stabilityScore?: number;
    motionScore?: number;
    steadyRatio?: number;
    exactOathMatched?: boolean;
  };
}

export interface TokenAttemptTrace {
  attempt: number;
  tokenSlot: string;
  provider: string;
  status: "success" | "rate_limited" | "error";
  httpStatus?: number;
  latencyMs: number;
}

export interface AIValidationResponse {
  passed: boolean;
  confidence: number;
  feedback: string;
  providerUsed: string;
  rotatedCount: number;
  traces: TokenAttemptTrace[];
}
