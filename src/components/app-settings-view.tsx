"use client";

import React, { memo, useCallback, useEffect, useId, useMemo, useState } from "react";
import { SUPPORTED_LOCALES, useI18n } from "@/lib/i18n/context";
import type { AppSettings, Locale, SocialAppId } from "@/lib/types";
import { getNativeLockerStatus, openNativeOverlaySettings, openNativeUsageAccessSettings, type NativeLockerStatus } from "@/lib/utils/capacitor-bridge";
import { dispatchPwaNotification, requestNotificationPermission } from "@/lib/utils/pwa-client";
import { DOOMSCROLL_SOCIAL_APPS, OPTIONAL_CHAT_APPS, SOCIAL_APP_NAMES } from "@/lib/utils/social-apps";
import { SocialPlatformIcon } from "./social-platform-icon";
import { SystemVectorIcon } from "./system-vector-icon";

interface AppSettingsViewProps {
  settings: AppSettings;
  serverKeysCount: number;
  canInstallPwa: boolean;
  isStandalonePwa: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onInstallPwa: () => void;
  onResetAllData: () => void;
}

const UNLOCK_GRANT_OPTIONS = [5, 10, 15, 20] as const;

export const AppSettingsView = memo(function AppSettingsView({ settings, serverKeysCount, canInstallPwa, isStandalonePwa, onUpdateSettings, onInstallPwa, onResetAllData }: AppSettingsViewProps) {
  const { locale, setLocale, t, format } = useI18n();
  const baseId = useId();

  const [notifPerm, setNotifPerm] = useState<NotificationPermission>("default");
  const [nativeStatus, setNativeStatus] = useState<NativeLockerStatus>({
    isNativeAndroid: false,
    usageAccessGranted: false,
    overlayPermissionGranted: false,
    cameraGranted: false,
    microphoneGranted: false,
    notificationsGranted: false,
    serviceRunning: false,
    interceptCount: 0,
    lastBlockedPackage: null,
  });

  const syncPermissions = useCallback(async () => {
    await Promise.resolve();
    const status = await getNativeLockerStatus();
    setNativeStatus(status);

    if (status.isNativeAndroid) {
      setNotifPerm(status.notificationsGranted ? "granted" : "default");
      return;
    }

    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPerm(Notification.permission);
    }
  }, []);

  useEffect(() => {
    void syncPermissions();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void syncPermissions();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [syncPermissions]);

  const handleOpenUsageAccess = useCallback(() => {
    void openNativeUsageAccessSettings();
  }, []);

  const handleOpenOverlayAccess = useCallback(() => {
    void openNativeOverlaySettings();
  }, []);

  const handleLocaleButtonClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const code = e.currentTarget.dataset.locale as Locale | undefined;
      if (code) setLocale(code);
    },
    [setLocale],
  );

  const handleStartTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onUpdateSettings({ bedtimeStart: e.target.value });
    },
    [onUpdateSettings],
  );

  const handleEndTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onUpdateSettings({ bedtimeEnd: e.target.value });
    },
    [onUpdateSettings],
  );

  const handleUnlockDurationChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onUpdateSettings({ unlockGrantMinutes: Number(e.target.value) });
    },
    [onUpdateSettings],
  );

  const handleAutoMusicChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onUpdateSettings({ autoStartMusicOnLock: e.target.checked });
    },
    [onUpdateSettings],
  );

  const handleToggleLockedAppClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const appId = e.currentTarget.dataset.appId as SocialAppId | undefined;
      if (!appId) return;

      const exists = settings.lockedApps.includes(appId);
      const next = exists ? settings.lockedApps.filter((id) => id !== appId) : [...settings.lockedApps, appId];
      if (next.length === 0) return;

      onUpdateSettings({ lockedApps: next });
    },
    [onUpdateSettings, settings.lockedApps],
  );

  const handleEnableNotifications = useCallback(async () => {
    const perm = await requestNotificationPermission();

    setNotifPerm(perm);
    onUpdateSettings({ notificationsEnabled: perm === "granted" });

    if (perm === "granted") {
      await dispatchPwaNotification(t.notifications.enabledTitle, t.notifications.enabledBody, "snooze-enabled");
    }
  }, [onUpdateSettings, t]);

  const handleConfirmReset = useCallback(() => {
    if (window.confirm(t.settings.resetConfirm)) {
      onResetAllData();
    }
  }, [onResetAllData, t]);

  const notifStatusLabel = useMemo(() => {
    if (notifPerm === "granted") return t.settings.notifAllowed;
    if (notifPerm === "denied") return t.settings.notifBlocked;
    return t.settings.enableNotifBtn;
  }, [notifPerm, t]);

  const serverValidationLabel = useMemo(() => (serverKeysCount > 0 ? format(t.settings.aiReadyLabel, { count: serverKeysCount }) : t.settings.aiLocalLabel), [format, serverKeysCount, t]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-[-0.03em] text-primary">{t.settings.pageTitle}</h1>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-2.5">
        <h2 className="text-base font-semibold text-primary">{t.settings.languageTitle}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SUPPORTED_LOCALES.map((opt) => {
            const active = locale === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                data-locale={opt.code}
                aria-pressed={active}
                onClick={handleLocaleButtonClick}
                className={`flex h-9 items-center justify-between rounded-md border px-3 text-xs font-medium transition-colors duration-100 ${
                  active ? "border-accent bg-brand/20 text-primary" : "border-control bg-canvas text-secondary hover:text-primary"
                }`}
              >
                <span className="truncate">{opt.nativeName}</span>
                {active && <SystemVectorIcon name="check" className="h-3.5 w-3.5 shrink-0 text-success" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold text-primary">{t.settings.scheduleTitle}</h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${baseId}-start`} className="block text-xs font-medium text-secondary">
              {t.settings.startLabel}
            </label>
            <input
              id={`${baseId}-start`}
              type="time"
              value={settings.bedtimeStart}
              onChange={handleStartTimeChange}
              className="mt-1 h-9 w-full rounded-md border border-control bg-canvas px-2.5 py-1 font-mono text-sm text-primary"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-end`} className="block text-xs font-medium text-secondary">
              {t.settings.endLabel}
            </label>
            <input
              id={`${baseId}-end`}
              type="time"
              value={settings.bedtimeEnd}
              onChange={handleEndTimeChange}
              className="mt-1 h-9 w-full rounded-md border border-control bg-canvas px-2.5 py-1 font-mono text-sm text-primary"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-duration`} className="block text-xs font-medium text-secondary">
            {t.settings.unlockDurationLabel}
          </label>
          <select
            id={`${baseId}-duration`}
            value={settings.unlockGrantMinutes}
            onChange={handleUnlockDurationChange}
            className="mt-1 h-9 w-full rounded-md border border-control bg-canvas px-2.5 py-1 font-mono text-sm text-primary"
          >
            {UNLOCK_GRANT_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} {t.settings.minutesSuffix}
              </option>
            ))}
          </select>
        </div>

        <label htmlFor={`${baseId}-automusic`} className="flex min-h-10 items-center justify-between gap-3 rounded-md border border-control bg-canvas px-3 py-1.5">
          <span className="text-sm text-primary">{t.settings.autoMusicLabel}</span>
          <input id={`${baseId}-automusic`} type="checkbox" checked={settings.autoStartMusicOnLock} onChange={handleAutoMusicChange} className="h-4 w-4 accent-brand" />
        </label>
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold text-primary">{t.settings.appsTitle}</h2>

        <div className="space-y-2">
          <p className="text-xs font-medium text-secondary">{t.settings.appsDoomscrollGroup}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DOOMSCROLL_SOCIAL_APPS.map((appId) => {
              const selected = settings.lockedApps.includes(appId);
              return (
                <button
                  key={appId}
                  type="button"
                  data-app-id={appId}
                  aria-pressed={selected}
                  onClick={handleToggleLockedAppClick}
                  className={`flex h-9 items-center justify-between rounded-md border px-2.5 text-xs font-medium transition-colors duration-100 ${
                    selected ? "border-accent bg-brand/20 text-primary" : "border-control bg-canvas text-secondary"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <SocialPlatformIcon appId={appId} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{SOCIAL_APP_NAMES[appId]}</span>
                  </span>
                  {selected && <SystemVectorIcon name="check" className="h-3.5 w-3.5 shrink-0 text-success" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-subtle pt-3">
          <p className="text-xs font-medium text-secondary">{t.settings.appsOptionalChatGroup}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {OPTIONAL_CHAT_APPS.map((appId) => {
              const selected = settings.lockedApps.includes(appId);
              return (
                <button
                  key={appId}
                  type="button"
                  data-app-id={appId}
                  aria-pressed={selected}
                  onClick={handleToggleLockedAppClick}
                  className={`flex h-9 items-center justify-between rounded-md border px-2.5 text-xs font-medium transition-colors duration-100 ${
                    selected ? "border-accent bg-brand/20 text-primary" : "border-control bg-canvas text-secondary"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <SocialPlatformIcon appId={appId} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{SOCIAL_APP_NAMES[appId]}</span>
                  </span>
                  {selected && <SystemVectorIcon name="check" className="h-3.5 w-3.5 shrink-0 text-success" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold text-primary">{t.settings.nativeLockTitle}</h2>

        {nativeStatus.isNativeAndroid ? (
          <div className="space-y-2.5">
            {nativeStatus.usageAccessGranted && nativeStatus.overlayPermissionGranted && (
              <p className="flex items-center gap-2 rounded-md border border-success bg-success/10 px-3 py-2 text-xs font-medium text-success">
                <SystemVectorIcon name="check" className="h-3.5 w-3.5 shrink-0" />
                <span>{t.settings.nativeLockReady}</span>
              </p>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleOpenUsageAccess}
                className={`flex min-h-10 items-center justify-between gap-2 rounded-md border px-3 text-xs font-medium ${
                  nativeStatus.usageAccessGranted ? "border-success/50 bg-success/10 text-success" : "border-control bg-canvas text-primary hover:border-primary"
                }`}
              >
                <span>{t.settings.nativeUsageBtn}</span>
                {nativeStatus.usageAccessGranted && <SystemVectorIcon name="check" className="h-3.5 w-3.5 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={handleOpenOverlayAccess}
                className={`flex min-h-10 items-center justify-between gap-2 rounded-md border px-3 text-xs font-medium ${
                  nativeStatus.overlayPermissionGranted ? "border-success/50 bg-success/10 text-success" : "border-control bg-canvas text-primary hover:border-primary"
                }`}
              >
                <span>{t.settings.nativeOverlayBtn}</span>
                {nativeStatus.overlayPermissionGranted && <SystemVectorIcon name="check" className="h-3.5 w-3.5 shrink-0" />}
              </button>
            </div>
          </div>
        ) : (
          <p className="rounded-md border border-subtle bg-canvas px-3 py-2 text-xs leading-relaxed text-secondary">{t.settings.pwaModeHint}</p>
        )}
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold text-primary">{t.settings.pwaTitle}</h2>

        {isStandalonePwa ? (
          <p className="rounded-md border border-success bg-success/10 px-3 py-2 text-xs font-medium text-success">{t.settings.installedBadge}</p>
        ) : canInstallPwa ? (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover"
          >
            <SystemVectorIcon name="download" className="h-4 w-4" />
            <span>{t.settings.installBtn}</span>
          </button>
        ) : (
          <p className="rounded-md border border-subtle bg-canvas px-3 py-2 text-xs text-secondary">{t.settings.installHint}</p>
        )}

        <button
          type="button"
          onClick={() => void handleEnableNotifications()}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-control bg-canvas px-4 text-sm font-medium text-primary hover:border-primary"
        >
          <SystemVectorIcon name="bell" className="h-4 w-4 text-accent" />
          <span>{notifStatusLabel}</span>
        </button>

        <p className="font-mono text-xs text-success">{serverValidationLabel}</p>
        <div className="border-t border-subtle pt-3">
          <button type="button" onClick={handleConfirmReset} className="min-h-10 w-full rounded-md border border-danger bg-danger/10 px-4 text-xs font-medium text-danger hover:bg-danger/20">
            {t.settings.resetBtn}
          </button>
        </div>
      </section>
    </div>
  );
});
