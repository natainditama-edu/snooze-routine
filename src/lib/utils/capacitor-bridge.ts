"use client";

import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import type { SocialAppId } from "../types";

export interface NativeLockerStatus {
  isNativeAndroid: boolean;
  usageAccessGranted: boolean;
  overlayPermissionGranted: boolean;
  cameraGranted: boolean;
  microphoneGranted: boolean;
  notificationsGranted: boolean;
  serviceRunning: boolean;
  interceptCount: number;
  lastBlockedPackage: string | null;
}

export interface BlockedAppInterceptEvent {
  packageName: string;
  appId: SocialAppId | "unknown";
  interceptCount: number;
  timestamp: number;
}

interface SnoozeNativeLockerPlugin {
  getDeviceIdentifier(): Promise<{ deviceId: string | null }>;
  getNativeStatus(): Promise<NativeLockerStatus>;
  requestUsageAccess(): Promise<{ opened: boolean }>;
  requestOverlayPermission(): Promise<{ opened: boolean }>;
  requestMediaPermissions(): Promise<{
    cameraGranted: boolean;
    microphoneGranted: boolean;
  }>;
  openAppSettings(): Promise<{ opened: boolean }>;
  startLockEnforcement(options: { lockedApps: SocialAppId[]; notificationTitle: string; notificationBody: string }): Promise<{ started: boolean; serviceRunning: boolean }>;
  stopLockEnforcement(): Promise<{ stopped: boolean }>;
  addListener(eventName: "blockedAppIntercepted", listenerFunc: (event: BlockedAppInterceptEvent) => void): Promise<PluginListenerHandle>;
}

const SnoozeNativeLocker = registerPlugin<SnoozeNativeLockerPlugin>("SnoozeNativeLocker");

const WEB_FALLBACK_STATUS: NativeLockerStatus = {
  isNativeAndroid: false,
  usageAccessGranted: false,
  overlayPermissionGranted: false,
  cameraGranted: false,
  microphoneGranted: false,
  notificationsGranted: false,
  serviceRunning: false,
  interceptCount: 0,
  lastBlockedPackage: null,
};

export function isCapacitorAndroid(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}

export async function getNativeDeviceIdentifier(): Promise<string | null> {
  if (!isCapacitorAndroid()) return null;
  try {
    const res = await SnoozeNativeLocker.getDeviceIdentifier();
    return typeof res.deviceId === "string" && res.deviceId.length >= 16 ? res.deviceId : null;
  } catch {
    return null;
  }
}

export async function getNativeLockerStatus(): Promise<NativeLockerStatus> {
  if (!isCapacitorAndroid()) {
    return WEB_FALLBACK_STATUS;
  }
  try {
    return await SnoozeNativeLocker.getNativeStatus();
  } catch {
    return {
      ...WEB_FALLBACK_STATUS,
      isNativeAndroid: true,
    };
  }
}

export async function openNativeUsageAccessSettings(): Promise<boolean> {
  if (!isCapacitorAndroid()) return false;
  try {
    const res = await SnoozeNativeLocker.requestUsageAccess();
    return res.opened;
  } catch {
    return false;
  }
}

export async function openNativeOverlaySettings(): Promise<boolean> {
  if (!isCapacitorAndroid()) return false;
  try {
    const res = await SnoozeNativeLocker.requestOverlayPermission();
    return res.opened;
  } catch {
    return false;
  }
}

export async function requestNativeMediaPermissions(): Promise<{
  cameraGranted: boolean;
  microphoneGranted: boolean;
} | null> {
  if (!isCapacitorAndroid()) return null;
  try {
    return await SnoozeNativeLocker.requestMediaPermissions();
  } catch {
    return null;
  }
}

export async function openNativeAppSystemSettings(): Promise<boolean> {
  if (!isCapacitorAndroid()) return false;
  try {
    const res = await SnoozeNativeLocker.openAppSettings();
    return res.opened;
  } catch {
    return false;
  }
}

export async function startNativeLockEnforcement(lockedApps: SocialAppId[], notificationTitle: string, notificationBody: string): Promise<boolean> {
  if (!isCapacitorAndroid()) return false;
  try {
    const res = await SnoozeNativeLocker.startLockEnforcement({
      lockedApps,
      notificationTitle,
      notificationBody,
    });
    return res.started;
  } catch {
    return false;
  }
}

export async function stopNativeLockEnforcement(): Promise<boolean> {
  if (!isCapacitorAndroid()) return false;
  try {
    const res = await SnoozeNativeLocker.stopLockEnforcement();
    return res.stopped;
  } catch {
    return false;
  }
}

export async function subscribeNativeAppIntercept(onIntercept: (event: BlockedAppInterceptEvent) => void): Promise<(() => void) | null> {
  if (!isCapacitorAndroid()) return null;
  try {
    const handle = await SnoozeNativeLocker.addListener("blockedAppIntercepted", onIntercept);
    return () => {
      void handle.remove();
    };
  } catch {
    return null;
  }
}
