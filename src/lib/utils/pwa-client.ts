"use client";

import { LocalNotifications } from "@capacitor/local-notifications";
import { BRAND_COLORS, BRAND_ICON_PATHS } from "./brand-metadata";
import { isCapacitorAndroid } from "./capacitor-bridge";

export async function registerSnoozeServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    return registration;
  } catch {
    return null;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (isCapacitorAndroid()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === "granted") return "granted";
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display === "granted") return "granted";
      if (requested.display === "denied") return "denied";
      return "default";
    } catch {
      // Fallback to Web Notification API below
    }
  }

  if (typeof window === "undefined" || !("Notification" in window)) {
    return "denied";
  }
  if (Notification.permission === "granted") {
    return "granted";
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export async function dispatchPwaNotification(title: string, body: string, tag = "snooze-routine"): Promise<boolean> {
  if (isCapacitorAndroid()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === "granted") {
        const numericId = Math.abs(Array.from(tag).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)) % 100000;
        await LocalNotifications.schedule({
          notifications: [
            {
              id: numericId || 1,
              title,
              body,
              smallIcon: "ic_stat_snooze",
              iconColor: BRAND_COLORS.brand,
            },
          ],
        });
        return true;
      }
    } catch {
      // Fallback to Web Notification API below
    }
  }

  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (Notification.permission !== "granted") {
    return false;
  }

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          tag,
          icon: BRAND_ICON_PATHS.icon192Png,
          badge: BRAND_ICON_PATHS.badge96Png,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      tag,
      icon: BRAND_ICON_PATHS.icon192Png,
      badge: BRAND_ICON_PATHS.badge96Png,
    });
    return true;
  } catch {
    return false;
  }
}

export interface WakeLockController {
  release: () => Promise<void>;
}

export async function acquireScreenWakeLock(): Promise<WakeLockController | null> {
  if (typeof window === "undefined" || !("wakeLock" in navigator) || !navigator.wakeLock) {
    return null;
  }
  try {
    const sentinel = await navigator.wakeLock.request("screen");
    return {
      release: async () => {
        try {
          await sentinel.release();
        } catch {
          // Ignore already-released sentinel
        }
      },
    };
  } catch {
    return null;
  }
}
