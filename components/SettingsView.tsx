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
      <h1 className="text-xl font-semibold tracking-[-0.03em] text-[#F1F1F4]">{t.settings.pageTitle}</h1>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-2.5">
        <h2 className="text-base font-semibold text-[#F1F1F4]">{t.settings.languageTitle}</h2>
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
                  active ? "border-[#8A94F0] bg-[#5E6AD2]/20 text-[#F1F1F4]" : "border-[#626675] bg-[#101014] text-[#9CA1AB] hover:text-[#F1F1F4]"
                }`}
              >
                <span className="truncate">{opt.nativeName}</span>
                {active && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#3DD68C]" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
        <h2 className="text-base font-semibold text-[#F1F1F4]">{t.settings.scheduleTitle}</h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${baseId}-start`} className="block text-xs font-medium text-[#9CA1AB]">
              {t.settings.startLabel}
            </label>
            <input
              id={`${baseId}-start`}
              type="time"
              value={settings.bedtimeStart}
              onChange={(e) => onUpdateSettings({ bedtimeStart: e.target.value })}
              className="mt-1 h-11 w-full rounded-md border border-[#626675] bg-[#101014] px-3 py-2 font-mono text-sm text-[#F1F1F4]"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-end`} className="block text-xs font-medium text-[#9CA1AB]">
              {t.settings.endLabel}
            </label>
            <input
              id={`${baseId}-end`}
              type="time"
              value={settings.bedtimeEnd}
              onChange={(e) => onUpdateSettings({ bedtimeEnd: e.target.value })}
              className="mt-1 h-11 w-full rounded-md border border-[#626675] bg-[#101014] px-3 py-2 font-mono text-sm text-[#F1F1F4]"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-duration`} className="block text-xs font-medium text-[#9CA1AB]">
            {t.settings.unlockDurationLabel}
          </label>
          <select
            id={`${baseId}-duration`}
            value={settings.unlockGrantMinutes}
            onChange={(e) => onUpdateSettings({ unlockGrantMinutes: Number(e.target.value) })}
            className="mt-1 h-11 w-full rounded-md border border-[#626675] bg-[#101014] px-3 py-2 font-mono text-sm text-[#F1F1F4]"
          >
            {[5, 10, 15, 20].map((m) => (
              <option key={m} value={m}>
                {m} {t.settings.minutesSuffix}
              </option>
            ))}
          </select>
        </div>

        <label htmlFor={`${baseId}-automusic`} className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-[#626675] bg-[#101014] px-3 py-2">
          <span className="text-sm text-[#F1F1F4]">{t.settings.autoMusicLabel}</span>
          <input
            id={`${baseId}-automusic`}
            type="checkbox"
            checked={settings.autoStartMusicOnLock}
            onChange={(e) => onUpdateSettings({ autoStartMusicOnLock: e.target.checked })}
            className="h-4.5 w-4.5 accent-[#5E6AD2]"
          />
        </label>
      </section>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-2.5">
        <h2 className="text-base font-semibold text-[#F1F1F4]">{t.settings.appsTitle}</h2>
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
                  selected ? "border-[#8A94F0] bg-[#5E6AD2]/20 text-[#F1F1F4]" : "border-[#626675] bg-[#101014] text-[#9CA1AB]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <SocialAppGlyph appId={appId} className="h-4 w-4" />
                  <span>{SOCIAL_APP_NAMES[appId]}</span>
                </span>
                {selected && <CheckIcon className="h-3.5 w-3.5 text-[#3DD68C]" />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
        <h2 className="text-base font-semibold text-[#F1F1F4]">{t.settings.pwaTitle}</h2>

        {isStandalonePwa ? (
          <p className="rounded-md border border-[#3DD68C] bg-[#3DD68C]/10 px-3 py-2.5 text-xs font-medium text-[#3DD68C]">{t.settings.installedBadge}</p>
        ) : deferredInstallPrompt ? (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white hover:bg-[#4E5BBF]"
          >
            <DownloadIcon className="h-4 w-4" />
            <span>{t.settings.installBtn}</span>
          </button>
        ) : (
          <p className="rounded-md border border-[#2C2C3A] bg-[#101014] px-3 py-2.5 text-xs text-[#9CA1AB]">{t.settings.installHint}</p>
        )}

        <button
          type="button"
          onClick={() => void handleEnableNotifications()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#626675] bg-[#101014] px-4 text-sm font-medium text-[#F1F1F4] hover:border-[#F1F1F4]"
        >
          <BellIcon className="h-4 w-4 text-[#8A94F0]" />
          <span>{notifPerm === "granted" ? t.settings.notifAllowed : notifPerm === "denied" ? t.settings.notifBlocked : t.settings.enableNotifBtn}</span>
        </button>

        <p className="font-mono text-xs text-[#3DD68C]">{serverKeysCount > 0 ? format(t.settings.aiReadyLabel, { count: serverKeysCount }) : t.settings.aiLocalLabel}</p>

        <div className="border-t border-[#2C2C3A] pt-3">
          <button
            type="button"
            onClick={handleConfirmReset}
            className="min-h-11 w-full rounded-md border border-[#FF6E6E] bg-[#FF6E6E]/10 px-4 text-xs font-medium text-[#FF6E6E] hover:bg-[#FF6E6E]/20"
          >
            {t.settings.resetBtn}
          </button>
        </div>
      </section>
    </div>
  );
}
