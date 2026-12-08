import crypto from "node:crypto";
import type { PersistedAppState } from "../types";
import { sanitizePersistedAppState } from "../utils/state-storage";

export const DEVICE_COOKIE_NAME = "snooze_device_id";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const SYNC_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const DEVICE_ID_RE = /^(web|and)_[a-f0-9]{16,64}$/;
const SYNC_CODE_RE = /^SNZ-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;

interface CloudMetaRecord {
  syncCode: string;
  updatedAt: number;
}

export interface CloudDeviceSnapshot {
  deviceId: string;
  syncCode: string | null;
  state: PersistedAppState | null;
  updatedAt: number | null;
}

function getRedisEndpoint(): { url: string; writeToken: string; readToken: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const writeToken = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  const readToken = (process.env.KV_REST_API_READ_ONLY_TOKEN || writeToken).trim();

  if (!url || !writeToken) {
    return null;
  }

  return { url, writeToken, readToken };
}

export function isCloudStorageConfigured(): boolean {
  return getRedisEndpoint() !== null;
}

export function isValidDeviceId(value: string | null | undefined): value is string {
  return typeof value === "string" && DEVICE_ID_RE.test(value);
}

export function normalizeSyncCode(raw: string): string | null {
  const compact = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  if (compact.length === 11 && compact.startsWith("SNZ")) {
    const formatted = `SNZ-${compact.slice(3, 7)}-${compact.slice(7, 11)}`;
    return SYNC_CODE_RE.test(formatted) ? formatted : null;
  }

  if (compact.length === 8) {
    const formatted = `SNZ-${compact.slice(0, 4)}-${compact.slice(4, 8)}`;
    return SYNC_CODE_RE.test(formatted) ? formatted : null;
  }

  return null;
}

export function createWebDeviceId(): string {
  return `web_${crypto.randomBytes(16).toString("hex")}`;
}

export function normalizeNativeAndroidId(rawHex: string | null | undefined): string | null {
  if (typeof rawHex !== "string") return null;
  const cleaned = rawHex
    .trim()
    .toLowerCase()
    .replace(/[^a-f0-9]/g, "");
  if (cleaned.length < 16) return null;
  return `and_${cleaned.slice(0, 32)}`;
}

function generateSyncCode(): string {
  const bytes = crypto.randomBytes(8);
  let chars = "";
  for (let i = 0; i < 8; i++) {
    chars += SYNC_CODE_ALPHABET[bytes[i] % SYNC_CODE_ALPHABET.length];
  }
  return `SNZ-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

async function runRedisCommand<T>(command: Array<string | number>, mode: "read" | "write" = "write"): Promise<T | null> {
  const endpoint = getRedisEndpoint();
  if (!endpoint) return null;

  const token = mode === "read" ? endpoint.readToken : endpoint.writeToken;
  try {
    const res = await fetch(endpoint.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const body = (await res.json()) as { result?: T; error?: string };
    if (body.error) {
      return null;
    }

    return body.result ?? null;
  } catch {
    return null;
  }
}

function stateKey(deviceId: string): string {
  return `snooze:device:${deviceId}:state`;
}

function metaKey(deviceId: string): string {
  return `snooze:device:${deviceId}:meta`;
}

function codeKey(syncCode: string): string {
  return `snooze:code:${syncCode}`;
}

export async function readCloudDeviceSnapshot(deviceId: string): Promise<CloudDeviceSnapshot> {
  if (!isValidDeviceId(deviceId) || !isCloudStorageConfigured()) {
    return {
      deviceId,
      syncCode: null,
      state: null,
      updatedAt: null,
    };
  }

  const [rawState, rawMeta] = await Promise.all([runRedisCommand<string>(["GET", stateKey(deviceId)], "read"), runRedisCommand<string>(["GET", metaKey(deviceId)], "read")]);

  let parsedState: PersistedAppState | null = null;
  if (typeof rawState === "string" && rawState.length > 0) {
    try {
      parsedState = sanitizePersistedAppState(JSON.parse(rawState));
    } catch {
      parsedState = null;
    }
  }

  let syncCode: string | null = null;
  let updatedAt: number | null = null;
  if (typeof rawMeta === "string" && rawMeta.length > 0) {
    try {
      const meta = JSON.parse(rawMeta) as Partial<CloudMetaRecord>;
      if (typeof meta.syncCode === "string" && SYNC_CODE_RE.test(meta.syncCode)) {
        syncCode = meta.syncCode;
      }
      if (typeof meta.updatedAt === "number" && Number.isFinite(meta.updatedAt)) {
        updatedAt = meta.updatedAt;
      }
    } catch {
      syncCode = null;
    }
  }

  return {
    deviceId,
    syncCode,
    state: parsedState,
    updatedAt,
  };
}

export async function ensureDeviceSyncCode(deviceId: string): Promise<string | null> {
  if (!isValidDeviceId(deviceId) || !isCloudStorageConfigured()) {
    return null;
  }

  const existing = await readCloudDeviceSnapshot(deviceId);
  if (existing.syncCode) {
    return existing.syncCode;
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateSyncCode();
    const claimed = await runRedisCommand<string>(["SET", codeKey(candidate), deviceId, "EX", ONE_YEAR_SECONDS, "NX"], "write");

    if (claimed === "OK") {
      const meta: CloudMetaRecord = {
        syncCode: candidate,
        updatedAt: Date.now(),
      };
      await runRedisCommand<string>(["SET", metaKey(deviceId), JSON.stringify(meta), "EX", ONE_YEAR_SECONDS], "write");
      return candidate;
    }
  }

  return null;
}

export async function writeCloudDeviceState(deviceId: string, state: PersistedAppState): Promise<{ ok: boolean; syncCode: string | null; updatedAt: number }> {
  const updatedAt = Date.now();
  if (!isValidDeviceId(deviceId) || !isCloudStorageConfigured()) {
    return { ok: false, syncCode: null, updatedAt };
  }

  const sanitized = sanitizePersistedAppState(state);
  const serialized = JSON.stringify(sanitized);
  if (serialized.length > 180_000) {
    return { ok: false, syncCode: null, updatedAt };
  }

  const syncCode = await ensureDeviceSyncCode(deviceId);
  const saved = await runRedisCommand<string>(["SET", stateKey(deviceId), serialized, "EX", ONE_YEAR_SECONDS], "write");

  if (syncCode) {
    const meta: CloudMetaRecord = { syncCode, updatedAt };
    await Promise.all([
      runRedisCommand<string>(["SET", metaKey(deviceId), JSON.stringify(meta), "EX", ONE_YEAR_SECONDS], "write"),
      runRedisCommand<string>(["EXPIRE", codeKey(syncCode), ONE_YEAR_SECONDS], "write"),
    ]);
  }

  return {
    ok: saved === "OK",
    syncCode,
    updatedAt,
  };
}

export async function resolveDeviceIdBySyncCode(rawCode: string): Promise<{ deviceId: string; syncCode: string } | null> {
  const normalized = normalizeSyncCode(rawCode);
  if (!normalized || !isCloudStorageConfigured()) {
    return null;
  }

  const mappedDeviceId = await runRedisCommand<string>(["GET", codeKey(normalized)], "read");
  if (!isValidDeviceId(mappedDeviceId)) {
    return null;
  }

  return {
    deviceId: mappedDeviceId,
    syncCode: normalized,
  };
}
