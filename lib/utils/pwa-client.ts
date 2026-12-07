"use client";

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
          icon: "/icon-192.svg",
          badge: "/icon-192.svg",
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      tag,
      icon: "/icon-192.svg",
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
