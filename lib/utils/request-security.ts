import type { NextRequest } from "next/server";
import type { AIValidationRequest, ChallengeType, Locale } from "../types";
import { isValidLocale } from "./locale-detection";

const ALLOWED_CHALLENGES = new Set<ChallengeType>(["typing_oath", "camera_pose", "mic_humming", "orbit_object", "camera_sway"]);
const IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const AUDIO_DATA_URL_RE = /^data:audio\/[a-zA-Z0-9.+-]{1,32}(;codecs=[a-zA-Z0-9.,_-]{1,32})?;base64,[A-Za-z0-9+/=]+$/;
const MAX_MEDIA_CHARS = 950_000;

interface RateBucket {
  timestamps: number[];
}

const ipBuckets = new Map<string, RateBucket>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;

const ALLOWED_TUNNEL_HOSTS = new Set<string>(["2977-85-155-79-10.ngrok-free.app"]);

function isTrustedHostname(hostname: string, headersList: Headers, fallbackHostname?: string): boolean {
  const lower = hostname.toLowerCase();
  if (ALLOWED_TUNNEL_HOSTS.has(lower) || lower.endsWith(".ngrok-free.app") || lower.endsWith(".ngrok.app")) {
    return true;
  }

  const forwardedHost = headersList.get("x-forwarded-host")?.split(",")[0]?.trim().split(":")[0]?.toLowerCase();
  if (forwardedHost && lower === forwardedHost) {
    return true;
  }

  const hostHeader = headersList.get("host")?.trim().split(":")[0]?.toLowerCase();
  if (hostHeader && lower === hostHeader) {
    return true;
  }

  if (fallbackHostname && lower === fallbackHostname.toLowerCase()) {
    return true;
  }

  return false;
}

export function verifySameOriginHeaders(headersList: Headers, fallbackHostname?: string): boolean {
  const secFetchSite = headersList.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const origin = headersList.get("origin");
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (!isTrustedHostname(originUrl.hostname, headersList, fallbackHostname)) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

export function verifySameOriginRequest(request: NextRequest): boolean {
  return verifySameOriginHeaders(request.headers, request.nextUrl.hostname);
}

export function extractClientIp(headersList: Headers): string {
  const forwarded = headersList.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || headersList.get("x-real-ip") || "local";
}

export function checkIpRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const existing = ipBuckets.get(ip)?.timestamps ?? [];
  const active = existing.filter((t) => t > cutoff);

  if (active.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    ipBuckets.set(ip, { timestamps: active });
    return { allowed: false, retryAfterSeconds };
  }

  active.push(now);
  ipBuckets.set(ip, { timestamps: active });

  if (ipBuckets.size > 500) {
    for (const [k, v] of ipBuckets.entries()) {
      if (v.timestamps.every((ts) => ts <= cutoff)) {
        ipBuckets.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function checkRateLimit(request: NextRequest): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  return checkIpRateLimit(extractClientIp(request.headers));
}

function sanitizePromptText(input: unknown, maxLen: number): string | undefined {
  if (typeof input !== "string") return undefined;
  const stripped = input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/["`\\]/g, "'")
    .trim();
  if (!stripped) return undefined;
  return stripped.slice(0, maxLen);
}

function validateMediaDataUrl(input: unknown, pattern: RegExp): string | undefined {
  if (typeof input !== "string" || input.length === 0) return undefined;
  if (input.length > MAX_MEDIA_CHARS) return undefined;
  if (!pattern.test(input)) return undefined;
  return input;
}

function clampMetric(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== "number" || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, val));
}

export function parseAndValidateAiPayload(raw: unknown): AIValidationRequest | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.challengeType !== "string" || !ALLOWED_CHALLENGES.has(obj.challengeType as ChallengeType)) {
    return null;
  }

  const locale: Locale = isValidLocale(obj.locale) ? obj.locale : "id";

  const imageBase64 = validateMediaDataUrl(obj.imageBase64, IMAGE_DATA_URL_RE);
  if (obj.imageBase64 !== undefined && !imageBase64) {
    return null;
  }

  const secondaryImageBase64 = validateMediaDataUrl(obj.secondaryImageBase64, IMAGE_DATA_URL_RE);
  if (obj.secondaryImageBase64 !== undefined && !secondaryImageBase64) {
    return null;
  }

  const audioBase64 = validateMediaDataUrl(obj.audioBase64, AUDIO_DATA_URL_RE);
  if (obj.audioBase64 !== undefined && !audioBase64) {
    return null;
  }

  const rawMetrics = obj.sensorMetrics && typeof obj.sensorMetrics === "object" && !Array.isArray(obj.sensorMetrics) ? (obj.sensorMetrics as Record<string, unknown>) : {};

  return {
    challengeType: obj.challengeType as ChallengeType,
    locale,
    targetPrompt: sanitizePromptText(obj.targetPrompt, 240),
    userText: sanitizePromptText(obj.userText, 600),
    imageBase64,
    secondaryImageBase64,
    audioBase64,
    audioMimeType: typeof obj.audioMimeType === "string" && /^audio\/[a-zA-Z0-9.+-]{1,32}$/.test(obj.audioMimeType.split(";")[0]) ? obj.audioMimeType.slice(0, 64) : undefined,
    sensorMetrics: {
      durationCompleted: clampMetric(rawMetrics.durationCompleted, 0, 600) ?? 0,
      stabilityScore: clampMetric(rawMetrics.stabilityScore, 0, 1),
      motionScore: clampMetric(rawMetrics.motionScore, 0, 1),
      steadyRatio: clampMetric(rawMetrics.steadyRatio, 0, 1),
      exactOathMatched: typeof rawMetrics.exactOathMatched === "boolean" ? rawMetrics.exactOathMatched : undefined,
    },
  };
}
