"use client";

import React, { useEffect, useId, useState } from "react";
import { SUPPORTED_LOCALES, useI18n } from "@/lib/i18n/context";
import { dispatchPwaNotification, requestNotificationPermission } from "@/lib/pwa";
import type { AppSettings, SocialAppId } from "@/lib/types";
import { BellIcon, CheckIcon, DownloadIcon, SOCIAL_APP_NAMES, SocialAppGlyph } from "./icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface SettingsViewProps {
  settings: AppSettings;
  deferredInstallPrompt: BeforeInstallPromptEvent | null;
  isStandalonePwa: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onInstallPwa: () => void;
  onResetAllData: () => void;
}

const ALL_SOCIAL_APPS: SocialAppId[] = ["tiktok", "instagram", "youtube", "x", "threads", "facebook"];

export function SettingsView({ settings, deferredInstallPrompt, isStandalonePwa, onUpdateSettings, onInstallPwa, onResetAllData }: SettingsViewProps) {
  const { locale, setLocale, t, format } = useI18n();
  const baseId = useId();
  const [notifPerm, setNotifPerm] = useState<NotificationPermission>("default");
  const [serverKeysCount, setServerKeysCount] = useState<number>(0);

  useEffect(() => {
    fetch("/api/ai/validate")
      .then((r) => r.json())
      .then((d: { serverKeysCount?: number }) => {
        if (typeof window !== "undefined" && "Notification" in window) {
          setNotifPerm(Notification.permission);
        }
        if (typeof d.serverKeysCount === "number") {
          setServerKeysCount(d.serverKeysCount);
        }
      })
      .catch(() => undefined);
  }, []);

  const toggleLockedApp = (appId: SocialAppId) => {
    const exists = settings.lockedApps.includes(appId);
    const next = exists ? settings.lockedApps.filter((id) => id !== appId) : [...settings.lockedApps, appId];
    if (next.length === 0) return;
    onUpdateSettings({ lockedApps: next });
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    onUpdateSettings({ notificationsEnabled: perm === "granted" });
    if (perm === "granted") {
      await dispatchPwaNotification(t.notifications.enabledTitle, t.notifications.enabledBody, "snooze-enabled");
    }
  };

  const handleConfirmReset = () => {
    if (window.confirm(t.settings.resetConfirm)) {
      onResetAllData();
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-[-0.03em] text-primary">{t.settings.pageTitle}</h1>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-2.5">
        <h2 className="text-base font-semibold text-primary">{t.settings.languageTitle}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {SUPPORTED_LOCALES.map((opt) => {
            const active = locale === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                aria-pressed={active}
                onClick={() => setLocale(opt.code)}
                className={`flex min-h-11 items-center justify-between rounded-md border px-3 text-sm font-medium transition-colors duration-100 ${
                  active ? "border-accent bg-brand/20 text-primary" : "border-control bg-canvas text-secondary hover:text-primary"
                }`}
              >
                <span className="truncate">{opt.nativeName}</span>
                {active && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-success" />}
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
              onChange={(e) => onUpdateSettings({ bedtimeStart: e.target.value })}
              className="mt-1 h-11 w-full rounded-md border border-control bg-canvas px-3 py-2 font-mono text-sm text-primary"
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
              onChange={(e) => onUpdateSettings({ bedtimeEnd: e.target.value })}
              className="mt-1 h-11 w-full rounded-md border border-control bg-canvas px-3 py-2 font-mono text-sm text-primary"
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
            onChange={(e) => onUpdateSettings({ unlockGrantMinutes: Number(e.target.value) })}
            className="mt-1 h-11 w-full rounded-md border border-control bg-canvas px-3 py-2 font-mono text-sm text-primary"
          >
            {[5, 10, 15, 20].map((m) => (
              <option key={m} value={m}>
                {m} {t.settings.minutesSuffix}
              </option>
            ))}
          </select>
        </div>

        <label htmlFor={`${baseId}-automusic`} className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-control bg-canvas px-3 py-2">
          <span className="text-sm text-primary">{t.settings.autoMusicLabel}</span>
          <input
            id={`${baseId}-automusic`}
            type="checkbox"
            checked={settings.autoStartMusicOnLock}
            onChange={(e) => onUpdateSettings({ autoStartMusicOnLock: e.target.checked })}
            className="h-4.5 w-4.5 accent-brand"
          />
        </label>
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-2.5">
        <h2 className="text-base font-semibold text-primary">{t.settings.appsTitle}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ALL_SOCIAL_APPS.map((appId) => {
            const selected = settings.lockedApps.includes(appId);
            return (
              <button
                key={appId}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleLockedApp(appId)}
                className={`flex min-h-11 items-center justify-between rounded-md border px-3 text-sm font-medium transition-colors duration-100 ${
                  selected ? "border-accent bg-brand/20 text-primary" : "border-control bg-canvas text-secondary"
                }`}
              >
                <span className="flex items-center gap-2">
                  <SocialAppGlyph appId={appId} className="h-4 w-4" />
                  <span>{SOCIAL_APP_NAMES[appId]}</span>
                </span>
                {selected && <CheckIcon className="h-3.5 w-3.5 text-success" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold text-primary">{t.settings.pwaTitle}</h2>

        {isStandalonePwa ? (
          <p className="rounded-md border border-success bg-success/10 px-3 py-2.5 text-xs font-medium text-success">{t.settings.installedBadge}</p>
        ) : deferredInstallPrompt ? (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover"
          >
            <DownloadIcon className="h-4 w-4" />
            <span>{t.settings.installBtn}</span>
          </button>
        ) : (
          <p className="rounded-md border border-subtle bg-canvas px-3 py-2.5 text-xs text-secondary">{t.settings.installHint}</p>
        )}

        <button
          type="button"
          onClick={() => void handleEnableNotifications()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-control bg-canvas px-4 text-sm font-medium text-primary hover:border-primary"
        >
          <BellIcon className="h-4 w-4 text-accent" />
          <span>{notifPerm === "granted" ? t.settings.notifAllowed : notifPerm === "denied" ? t.settings.notifBlocked : t.settings.enableNotifBtn}</span>
        </button>

        <p className="font-mono text-xs text-success">{serverKeysCount > 0 ? format(t.settings.aiReadyLabel, { count: serverKeysCount }) : t.settings.aiLocalLabel}</p>

        <div className="border-t border-subtle pt-3">
          <button type="button" onClick={handleConfirmReset} className="min-h-11 w-full rounded-md border border-danger bg-danger/10 px-4 text-xs font-medium text-danger hover:bg-danger/20">
            {t.settings.resetBtn}
          </button>
        </div>
      </section>
    </div>
  );
}
