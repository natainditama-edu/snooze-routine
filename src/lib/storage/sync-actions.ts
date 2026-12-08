"use server";

import { cookies, headers } from "next/headers";
import type { PersistedAppState } from "../types";
import { checkIpRateLimit, extractClientIp, verifySameOriginHeaders } from "../utils/request-security";
import {
  DEVICE_COOKIE_NAME,
  createWebDeviceId,
  ensureDeviceSyncCode,
  isCloudStorageConfigured,
  isValidDeviceId,
  normalizeNativeAndroidId,
  readCloudDeviceSnapshot,
  resolveDeviceIdBySyncCode,
  writeCloudDeviceState,
} from "./cloud-store";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export interface InitializeDeviceSessionResult {
  ok: boolean;
  cloudSyncReady: boolean;
  deviceId: string | null;
  syncCode: string | null;
  cloudState: PersistedAppState | null;
  updatedAt: number | null;
}

export interface SaveCloudStateResult {
  ok: boolean;
  syncCode: string | null;
  updatedAt: number;
}

export interface PullCloudStateResult {
  ok: boolean;
  changed: boolean;
  syncCode: string | null;
  updatedAt: number | null;
  cloudState: PersistedAppState | null;
}

export interface LinkSyncCodeResult {
  ok: boolean;
  errorCode?: "INVALID_FORMAT" | "NOT_FOUND" | "RATE_LIMITED" | "UNAVAILABLE";
  deviceId?: string;
  syncCode?: string;
  updatedAt?: number | null;
  cloudState?: PersistedAppState | null;
}

async function setDeviceCookie(deviceId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(DEVICE_COOKIE_NAME, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
  });
}

export async function initializeDeviceSessionAction(nativeAndroidId?: string): Promise<InitializeDeviceSessionResult> {
  const headerStore = await headers();
  if (!verifySameOriginHeaders(headerStore)) {
    return {
      ok: false,
      cloudSyncReady: false,
      deviceId: null,
      syncCode: null,
      cloudState: null,
      updatedAt: null,
    };
  }

  const cookieStore = await cookies();
  const existingCookie = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  const normalizedAndroid = normalizeNativeAndroidId(nativeAndroidId);

  let deviceId: string;
  if (isValidDeviceId(existingCookie)) {
    deviceId = existingCookie;
  } else if (normalizedAndroid) {
    deviceId = normalizedAndroid;
    await setDeviceCookie(deviceId);
  } else {
    deviceId = createWebDeviceId();
    await setDeviceCookie(deviceId);
  }

  const cloudReady = isCloudStorageConfigured();
  if (!cloudReady) {
    return {
      ok: true,
      cloudSyncReady: false,
      deviceId,
      syncCode: null,
      cloudState: null,
      updatedAt: null,
    };
  }

  const snapshot = await readCloudDeviceSnapshot(deviceId);
  const syncCode = snapshot.syncCode ?? (await ensureDeviceSyncCode(deviceId));

  return {
    ok: true,
    cloudSyncReady: true,
    deviceId,
    syncCode,
    cloudState: snapshot.state,
    updatedAt: snapshot.updatedAt,
  };
}

export async function saveCloudStateAction(state: PersistedAppState): Promise<SaveCloudStateResult> {
  const headerStore = await headers();
  if (!verifySameOriginHeaders(headerStore)) {
    return { ok: false, syncCode: null, updatedAt: Date.now() };
  }

  const ip = extractClientIp(headerStore);
  const rate = checkIpRateLimit(ip);
  if (!rate.allowed) {
    return { ok: false, syncCode: null, updatedAt: Date.now() };
  }

  if (!isCloudStorageConfigured()) {
    return { ok: false, syncCode: null, updatedAt: Date.now() };
  }

  const cookieStore = await cookies();
  let deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  if (!isValidDeviceId(deviceId)) {
    deviceId = createWebDeviceId();
    await setDeviceCookie(deviceId);
  }

  return writeCloudDeviceState(deviceId, state);
}

export async function pullCloudStateAction(knownUpdatedAt = 0): Promise<PullCloudStateResult> {
  const headerStore = await headers();
  if (!verifySameOriginHeaders(headerStore) || !isCloudStorageConfigured()) {
    return {
      ok: false,
      changed: false,
      syncCode: null,
      updatedAt: null,
      cloudState: null,
    };
  }

  const cookieStore = await cookies();
  const deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  if (!isValidDeviceId(deviceId)) {
    return {
      ok: true,
      changed: false,
      syncCode: null,
      updatedAt: null,
      cloudState: null,
    };
  }

  const snapshot = await readCloudDeviceSnapshot(deviceId);
  const hasNewer = snapshot.state !== null && typeof snapshot.updatedAt === "number" && snapshot.updatedAt > knownUpdatedAt;

  return {
    ok: true,
    changed: hasNewer,
    syncCode: snapshot.syncCode,
    updatedAt: snapshot.updatedAt,
    cloudState: hasNewer ? snapshot.state : null,
  };
}

export async function linkDeviceBySyncCodeAction(rawCode: string): Promise<LinkSyncCodeResult> {
  const headerStore = await headers();
  if (!verifySameOriginHeaders(headerStore)) {
    return { ok: false, errorCode: "UNAVAILABLE" };
  }

  const ip = extractClientIp(headerStore);
  const rate = checkIpRateLimit(ip);
  if (!rate.allowed) {
    return { ok: false, errorCode: "RATE_LIMITED" };
  }

  if (!isCloudStorageConfigured()) {
    return { ok: false, errorCode: "UNAVAILABLE" };
  }

  const compact = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (compact.length !== 8 && !(compact.length === 11 && compact.startsWith("SNZ"))) {
    return { ok: false, errorCode: "INVALID_FORMAT" };
  }

  const resolved = await resolveDeviceIdBySyncCode(rawCode);
  if (!resolved) {
    return { ok: false, errorCode: "NOT_FOUND" };
  }

  await setDeviceCookie(resolved.deviceId);
  const snapshot = await readCloudDeviceSnapshot(resolved.deviceId);

  return {
    ok: true,
    deviceId: resolved.deviceId,
    syncCode: resolved.syncCode,
    updatedAt: snapshot.updatedAt,
    cloudState: snapshot.state,
  };
}
