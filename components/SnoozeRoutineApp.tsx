"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { I18nProvider, SUPPORTED_LOCALES, formatTemplate, getDictionary } from "@/lib/i18n/context";
import { MellowSynthEngine, parseMusicUrl } from "@/lib/music-parser";
import { acquireScreenWakeLock, dispatchPwaNotification, registerSnoozeServiceWorker, type WakeLockController } from "@/lib/pwa";
import { createInitialAppState, formatLocalDateKey, getMinutesUntilBedtime, getRequiredChallengeCount, isTimeInBedtimeWindow, loadAppState, saveAppState } from "@/lib/storage";
import type { AppSettings, BrainDumpCategory, DailySleepRecord, Locale, MusicPreset, NavTab, PersistedAppState, SessionLogEntry, SocialAppId } from "@/lib/types";
import { BottomNav } from "./BottomNav";
import { BrainDumpSection } from "./BrainDumpSection";
import { ChallengeGateModal } from "./ChallengeGateModal";
import { AlertTriangleIcon, LockIcon, MoonLockIcon, SOCIAL_APP_NAMES, SOCIAL_APP_URLS, SocialAppGlyph, UnlockIcon } from "./icons";
import { LockScreenOverlay } from "./LockScreenOverlay";
import { MusicPlayerSection } from "./MusicPlayerSection";
import { OnboardingView } from "./OnboardingView";
import { SettingsView } from "./SettingsView";
import { StatsView } from "./StatsView";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function formatNowHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatRemainingMMSS(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function upsertTodayRecord(records: DailySleepRecord[], dateKey: string, update: { onTime: boolean; bolosDelta: number; savedDelta: number }): DailySleepRecord[] {
  const idx = records.findIndex((r) => r.date === dateKey);
  if (idx === -1) {
    return [
      ...records,
      {
        date: dateKey,
        onTime: update.onTime,
        bolosCount: update.bolosDelta,
        savedMinutes: update.savedDelta,
      },
    ].slice(-30);
  }
  return records.map((rec, i) =>
    i === idx
      ? {
          ...rec,
          onTime: rec.onTime && update.onTime,
          bolosCount: rec.bolosCount + update.bolosDelta,
          savedMinutes: rec.savedMinutes + update.savedDelta,
        }
      : rec,
  );
}

export function SnoozeRoutineApp() {
  const langSelectId = useId();
  const [state, setState] = useState<PersistedAppState>(() => createInitialAppState());
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<NavTab>("sleep");

  const [nowTimestamp, setNowTimestamp] = useState<number>(0);
  const [clockHHMM, setClockHHMM] = useState<string>("--:--");
  const [nowMinutesOfDay, setNowMinutesOfDay] = useState<number>(22 * 60);

  const [challengeModalOpen, setChallengeModalOpen] = useState<boolean>(false);
  const [targetSocialApp, setTargetSocialApp] = useState<SocialAppId | null>(null);
  const [showEscapeViolationAlert, setShowEscapeViolationAlert] = useState<boolean>(false);
  const [hadEscapeWarning, setHadEscapeWarning] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");

  const synthRef = useRef<MellowSynthEngine | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [musicRemainingSeconds, setMusicRemainingSeconds] = useState<number>(0);
  const [musicTotalSeconds, setMusicTotalSeconds] = useState<number>(30 * 60);
  const [musicTimerFinished, setMusicTimerFinished] = useState<boolean>(false);

  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalonePwa, setIsStandalonePwa] = useState<boolean>(false);
  const hiddenStartedAtRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockController | null>(null);

  const dict = getDictionary(state.locale);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? "" : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const ts = now.getTime();
      setNowTimestamp(ts);
      setClockHHMM(formatNowHHMM(now));
      setNowMinutesOfDay(now.getHours() * 60 + now.getMinutes());
      setState((prev) => {
        if (prev.unlockedUntilTimestamp !== null && ts >= prev.unlockedUntilTimestamp) {
          return {
            ...prev,
            unlockedUntilTimestamp: null,
          };
        }
        return prev;
      });
    };

    const rafId = window.requestAnimationFrame(() => {
      const loaded = loadAppState();
      setState(loaded);
      setMusicTotalSeconds(loaded.settings.defaultSleepTimerMinutes * 60);
      updateClock();
      setHydrated(true);

      if (window.matchMedia("(display-mode: standalone)").matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true) {
        setIsStandalonePwa(true);
      }
    });

    const clockInterval = window.setInterval(updateClock, 1000);
    void registerSnoozeServiceWorker();

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(clockInterval);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      synthRef.current?.stopImmediate();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
    if (typeof document !== "undefined") {
      document.documentElement.lang = state.locale;
    }
  }, [state, hydrated]);

  const appendLog = useCallback(
    (kind: SessionLogEntry["kind"], detail: string) => {
      setState((prev) => {
        const nextNum = prev.sessionLogs.length + 1;
        const entry: SessionLogEntry = {
          id: `log-${Date.now()}`,
          code: `LOG-${String(nextNum).padStart(2, "0")}`,
          kind,
          timestamp: clockHHMM,
          detail,
        };
        return {
          ...prev,
          sessionLogs: [entry, ...prev.sessionLogs].slice(0, 30),
        };
      });
    },
    [clockHHMM],
  );

  const handleStopMusic = useCallback(() => {
    synthRef.current?.fadeOutAndStop(1.2);
    setIsMusicPlaying(false);
    setMusicRemainingSeconds(0);
  }, []);

  const handleStartMusic = useCallback(
    (durationMinutes: number, presetOverrideId?: string) => {
      const targetId = presetOverrideId ?? state.selectedMusicId;
      const preset = state.musicPresets.find((p) => p.id === targetId) ?? state.musicPresets[0];
      if (!preset) return;

      const totalSec = Math.max(60, Math.round(durationMinutes * 60));
      setMusicTotalSeconds(totalSec);
      setMusicRemainingSeconds(totalSec);
      setMusicTimerFinished(false);
      setIsMusicPlaying(true);

      const parsed = parseMusicUrl(preset.url);
      if (parsed?.platform === "builtin") {
        if (!synthRef.current) {
          synthRef.current = new MellowSynthEngine();
        }
        synthRef.current.start(preset.synthId ?? "midnight-piano", 0.25);
      } else {
        synthRef.current?.stopImmediate();
      }
    },
    [state.musicPresets, state.selectedMusicId],
  );

  useEffect(() => {
    if (!isMusicPlaying) return;
    const timer = window.setInterval(() => {
      setMusicRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          synthRef.current?.fadeOutAndStop(2.0);
          setIsMusicPlaying(false);
          setMusicTimerFinished(true);

          const activePreset = state.musicPresets.find((p) => p.id === state.selectedMusicId);
          appendLog("music_completed", activePreset?.title ?? dict.music.title);
          void dispatchPwaNotification(dict.notifications.musicDoneTitle, dict.notifications.musicDoneBody, "snooze-music-done");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isMusicPlaying, state.musicPresets, state.selectedMusicId, appendLog, dict.music.title, dict.notifications.musicDoneBody, dict.notifications.musicDoneTitle]);

  const isTemporarilyUnlocked = hydrated && state.unlockedUntilTimestamp !== null && nowTimestamp < state.unlockedUntilTimestamp;
  const inScheduledNightWindow = hydrated ? isTimeInBedtimeWindow(nowMinutesOfDay, state.settings.bedtimeStart, state.settings.bedtimeEnd) : false;
  const isNightRestrictionActive = state.isLockActive || inScheduledNightWindow;
  const showFullScreenLock = hydrated && state.onboardingCompleted && state.isLockActive && !isTemporarilyUnlocked;

  useEffect(() => {
    if (!showFullScreenLock) {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
      return;
    }
    void acquireScreenWakeLock().then((wl) => {
      wakeLockRef.current = wl;
    });
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, [showFullScreenLock]);

  useEffect(() => {
    if (!showFullScreenLock || challengeModalOpen) {
      hiddenStartedAtRef.current = null;
      return;
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenStartedAtRef.current = Date.now();
        setHadEscapeWarning(true);
        void dispatchPwaNotification(dict.notifications.escapeTitle, dict.notifications.escapeBody, "snooze-escape-warning");
      } else if (document.visibilityState === "visible") {
        const started = hiddenStartedAtRef.current;
        hiddenStartedAtRef.current = null;
        if (started && Date.now() - started >= 15_000) {
          const todayKey = formatLocalDateKey(new Date());
          setState((prev) => ({
            ...prev,
            bolosCount: prev.bolosCount + 1,
            currentStreak: 0,
            dailyRecords: upsertTodayRecord(prev.dailyRecords, todayKey, {
              onTime: false,
              bolosDelta: 1,
              savedDelta: 0,
            }),
          }));
          appendLog("escape_violation", dict.sleepView.escapeAlertTitle);
          setShowEscapeViolationAlert(true);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [showFullScreenLock, challengeModalOpen, appendLog, dict.notifications.escapeBody, dict.notifications.escapeTitle, dict.sleepView.escapeAlertTitle]);

  const handleSetLocale = useCallback((nextLocale: Locale) => {
    setState((prev) => ({ ...prev, locale: nextLocale }));
  }, []);

  const handleActivateSleepLock = () => {
    setHadEscapeWarning(false);
    setState((prev) => ({
      ...prev,
      isLockActive: true,
      unlockedUntilTimestamp: null,
    }));
    if (state.settings.autoStartMusicOnLock && !isMusicPlaying) {
      handleStartMusic(state.settings.defaultSleepTimerMinutes);
    }
  };

  const handleSocialAppAction = (appId: SocialAppId | null) => {
    if (!isNightRestrictionActive || isTemporarilyUnlocked) {
      if (appId && typeof window !== "undefined") {
        window.open(SOCIAL_APP_URLS[appId], "_blank", "noopener,noreferrer");
      }
      return;
    }
    setTargetSocialApp(appId);
    setChallengeModalOpen(true);
  };

  const handleGiveUpChallengeAndSleep = (stepReached: number) => {
    setChallengeModalOpen(false);
    setTargetSocialApp(null);
    const todayKey = formatLocalDateKey(new Date());
    setState((prev) => ({
      ...prev,
      totalSavedMinutes: prev.totalSavedMinutes + 30,
      dailyRecords: upsertTodayRecord(prev.dailyRecords, todayKey, {
        onTime: true,
        bolosDelta: 0,
        savedDelta: 30,
      }),
    }));
    appendLog("challenge_aborted_saved", `${dict.stats.logKinds.challenge_aborted_saved} (#${stepReached})`);
    showToast(dict.challenges.resistedToast);
  };

  const handleCompletedAllChallenges = (totalCompleted: number) => {
    setChallengeModalOpen(false);
    const grantMs = state.settings.unlockGrantMinutes * 60 * 1000;
    const unlockedApp = targetSocialApp;
    const appLabel = unlockedApp ? SOCIAL_APP_NAMES[unlockedApp] : dict.status.tempOpen;
    const todayKey = formatLocalDateKey(new Date());

    setState((prev) => ({
      ...prev,
      bolosCount: prev.bolosCount + 1,
      currentStreak: 0,
      isLockActive: false,
      unlockedUntilTimestamp: Date.now() + grantMs,
      dailyRecords: upsertTodayRecord(prev.dailyRecords, todayKey, {
        onTime: false,
        bolosDelta: 1,
        savedDelta: 0,
      }),
    }));

    appendLog("emergency_unlock", `${appLabel} (${totalCompleted})`);
    setTargetSocialApp(null);

    if (unlockedApp && typeof window !== "undefined") {
      window.open(SOCIAL_APP_URLS[unlockedApp], "_blank", "noopener,noreferrer");
    }
  };

  const handleCompleteDisciplinedNight = () => {
    handleStopMusic();
    const todayKey = formatLocalDateKey(new Date());
    setState((prev) => {
      const nextStreak = prev.currentStreak + 1;
      const nextBest = Math.max(prev.bestStreak, nextStreak);
      return {
        ...prev,
        isLockActive: false,
        currentStreak: nextStreak,
        bestStreak: nextBest,
        totalSavedMinutes: prev.totalSavedMinutes + 60,
        dailyRecords: upsertTodayRecord(prev.dailyRecords, todayKey, {
          onTime: true,
          bolosDelta: 0,
          savedDelta: 60,
        }),
      };
    });
    appendLog("sleep_on_time", dict.lockOverlay.wakeSavedToast);
    showToast(dict.lockOverlay.wakeSavedToast);
  };

  const handleAddBrainDump = (text: string, category: BrainDumpCategory) => {
    setState((prev) => {
      const codeNum = prev.brainDumpItems.length + 1;
      const newItem = {
        id: `bd-${Date.now()}`,
        code: `BD-${String(codeNum).padStart(2, "0")}`,
        text,
        category,
        done: false,
        createdAt: clockHHMM,
      };
      return {
        ...prev,
        brainDumpItems: [newItem, ...prev.brainDumpItems],
      };
    });
  };

  const handleToggleBrainDump = (id: string) => {
    setState((prev) => ({
      ...prev,
      brainDumpItems: prev.brainDumpItems.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    }));
  };

  const handleDeleteBrainDump = (id: string) => {
    setState((prev) => ({
      ...prev,
      brainDumpItems: prev.brainDumpItems.filter((item) => item.id !== id),
    }));
  };

  const handleClearCompletedBrainDump = () => {
    setState((prev) => ({
      ...prev,
      brainDumpItems: prev.brainDumpItems.filter((item) => !item.done),
    }));
  };

  const handleSelectMusicPreset = (id: string) => {
    setState((prev) => ({ ...prev, selectedMusicId: id }));
    if (isMusicPlaying) {
      const mins = Math.max(1, Math.round(musicTotalSeconds / 60));
      handleStartMusic(mins, id);
    }
  };

  const handleAddMusicPreset = (preset: MusicPreset) => {
    setState((prev) => ({
      ...prev,
      musicPresets: [preset, ...prev.musicPresets],
    }));
  };

  const handleDeleteMusicPreset = (id: string) => {
    setState((prev) => {
      const filtered = prev.musicPresets.filter((p) => p.id !== id);
      const nextSelected = prev.selectedMusicId === id ? (filtered[0]?.id ?? "") : prev.selectedMusicId;
      return {
        ...prev,
        musicPresets: filtered,
        selectedMusicId: nextSelected,
      };
    });
  };

  const handleChangeMusicTimer = (minutes: number) => {
    setMusicTotalSeconds(minutes * 60);
    if (isMusicPlaying) {
      setMusicRemainingSeconds(minutes * 60);
    }
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        defaultSleepTimerMinutes: minutes,
      },
    }));
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  };

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredInstallPrompt(null);
      setIsStandalonePwa(true);
    }
  };

  const requiredChallenges = getRequiredChallengeCount(state.bolosCount);
  const minsUntilBedtime = getMinutesUntilBedtime(nowMinutesOfDay, state.settings.bedtimeStart);
  const hrsUntil = Math.floor(minsUntilBedtime / 60);
  const remMinsUntil = minsUntilBedtime % 60;

  return (
    <I18nProvider locale={state.locale} setLocale={handleSetLocale}>
      <div className="min-h-dvh bg-[#101014] text-[#F1F1F4]">
        <div className="mx-auto flex min-h-dvh w-full max-w-xl md:max-w-4xl flex-col pb-24">
          <header className="sticky top-0 z-20 border-b border-[#2C2C3A] bg-[#101014] px-4 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#5E6AD2]/20 text-[#8A94F0]">
                  <MoonLockIcon className="h-4.5 w-4.5" />
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold tracking-[-0.02em] text-[#F1F1F4]">{dict.appName}</span>
                  <span className="font-mono text-xs text-[#9CA1AB]">{clockHHMM}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor={langSelectId} className="sr-only">
                  {dict.settings.languageTitle}
                </label>
                <select
                  id={langSelectId}
                  value={state.locale}
                  onChange={(e) => handleSetLocale(e.target.value as Locale)}
                  className="h-11 rounded-md border border-[#626675] bg-[#1B1B25] px-3 py-2 text-xs font-medium text-[#F1F1F4]"
                >
                  {SUPPORTED_LOCALES.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.nativeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </header>

          {toastMessage && (
            <div role="status" className="mx-4 mt-3 rounded-md border border-[#3DD68C] bg-[#3DD68C]/15 px-3 py-2 text-xs font-medium text-[#3DD68C]">
              {toastMessage}
            </div>
          )}

          {showEscapeViolationAlert && (
            <div role="alert" className="mx-4 mt-3 rounded-lg border border-[#FF6E6E] bg-[#FF6E6E]/15 p-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6E6E]" />
                <div className="flex-1 space-y-1.5">
                  <p className="text-xs font-semibold text-[#FF6E6E]">{dict.sleepView.escapeAlertTitle}</p>
                  <p className="text-xs leading-relaxed text-[#F1F1F4]">{dict.sleepView.escapeAlertBody}</p>
                  <button type="button" onClick={() => setShowEscapeViolationAlert(false)} className="min-h-11 rounded-md border border-[#FF6E6E] bg-[#1B1B25] px-3 text-xs font-medium text-[#F1F1F4]">
                    {dict.sleepView.dismissBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 px-4 py-4">
            {!state.onboardingCompleted ? (
              <OnboardingView
                bedtimeStart={state.settings.bedtimeStart}
                bedtimeEnd={state.settings.bedtimeEnd}
                onChangeSchedule={(start, end) =>
                  handleUpdateSettings({
                    bedtimeStart: start,
                    bedtimeEnd: end,
                  })
                }
                onCompleteOnboarding={(notifGranted) =>
                  setState((prev) => ({
                    ...prev,
                    onboardingCompleted: true,
                    settings: {
                      ...prev.settings,
                      notificationsEnabled: notifGranted,
                    },
                  }))
                }
              />
            ) : (
              activeTab === "sleep" && (
                <div className="space-y-4">
                  <h1 className="text-xl font-semibold tracking-[-0.03em] text-[#F1F1F4]">{dict.sleepView.pageTitle}</h1>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <div className="space-y-4">
                      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 shadow-[0_0_24px_rgba(94,106,210,0.14)] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#9CA1AB]">{dict.sleepView.windowLabel}</span>
                          <span className="rounded-sm bg-[#252536] px-2 py-0.5 font-mono text-xs font-medium text-[#8A94F0]">
                            {formatTemplate(dict.status.gateCount, {
                              count: requiredChallenges,
                            })}
                          </span>
                        </div>

                        <div>
                          <p className="font-mono text-2xl font-semibold tracking-[-0.03em] text-[#F1F1F4]">
                            {state.settings.bedtimeStart} - {state.settings.bedtimeEnd}
                          </p>
                          <p className="mt-0.5 text-xs text-[#9CA1AB]">
                            {isNightRestrictionActive
                              ? dict.sleepView.activeNow
                              : formatTemplate(dict.sleepView.startsIn, {
                                  hours: hrsUntil,
                                  mins: remMinsUntil,
                                })}
                          </p>
                        </div>

                        {isTemporarilyUnlocked && state.unlockedUntilTimestamp !== null && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#F0C000] bg-[#F0C000]/10 px-3 py-2">
                            <span className="text-xs text-[#F0C000]">
                              {formatTemplate(dict.sleepView.tempOpenNotice, {
                                time: formatRemainingMMSS(state.unlockedUntilTimestamp - nowTimestamp),
                              })}
                            </span>
                            <button type="button" onClick={handleActivateSleepLock} className="min-h-11 rounded-md bg-[#F0C000] px-3 text-xs font-semibold text-[#101014]">
                              {dict.sleepView.relockBtn}
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleActivateSleepLock}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white transition-colors duration-100 hover:bg-[#4E5BBF] active:bg-[#4550AD]"
                        >
                          <LockIcon className="h-4 w-4" />
                          <span>{dict.sleepView.lockNowBtn}</span>
                        </button>
                      </section>

                      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
                        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#F1F1F4]">{dict.sleepView.appsTitle}</h2>

                        <div className="grid grid-cols-2 gap-2">
                          {state.settings.lockedApps.map((appId) => {
                            const lockedNow = isNightRestrictionActive && !isTemporarilyUnlocked;
                            return (
                              <button
                                key={appId}
                                type="button"
                                onClick={() => handleSocialAppAction(appId)}
                                className="flex min-h-11 items-center justify-between rounded-md border border-[#626675] bg-[#101014] px-3 py-2 text-xs font-medium text-[#F1F1F4] transition-colors duration-100 hover:border-[#F1F1F4] active:bg-[#1F1F2E]"
                              >
                                <span className="flex items-center gap-2">
                                  <SocialAppGlyph appId={appId} className="h-4 w-4 text-[#8A94F0]" />
                                  <span>{SOCIAL_APP_NAMES[appId]}</span>
                                </span>
                                {lockedNow ? (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#FF6E6E]">
                                    <LockIcon className="h-3.5 w-3.5" />
                                    <span>{dict.sleepView.lockedBadge}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#3DD68C]">
                                    <UnlockIcon className="h-3.5 w-3.5" />
                                    <span>{dict.sleepView.openBadge}</span>
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    </div>

                    <div className="space-y-4">
                      <MusicPlayerSection
                        presets={state.musicPresets}
                        selectedId={state.selectedMusicId}
                        isPlaying={isMusicPlaying}
                        remainingSeconds={musicRemainingSeconds}
                        totalTimerSeconds={musicTotalSeconds}
                        timerJustFinished={musicTimerFinished}
                        onSelectPreset={handleSelectMusicPreset}
                        onStartPlayback={handleStartMusic}
                        onStopPlayback={handleStopMusic}
                        onChangeTimerDuration={handleChangeMusicTimer}
                        onAddPreset={handleAddMusicPreset}
                        onDeletePreset={handleDeleteMusicPreset}
                      />

                      <BrainDumpSection
                        items={state.brainDumpItems}
                        onAddItem={handleAddBrainDump}
                        onToggleItem={handleToggleBrainDump}
                        onDeleteItem={handleDeleteBrainDump}
                        onClearCompleted={handleClearCompletedBrainDump}
                      />
                    </div>
                  </div>
                </div>
              )
            )}

            {state.onboardingCompleted && activeTab === "stats" && (
              <StatsView
                currentStreak={state.currentStreak}
                bestStreak={state.bestStreak}
                bolosCount={state.bolosCount}
                totalSavedMinutes={state.totalSavedMinutes}
                dailyRecords={state.dailyRecords}
                brainDumpItems={state.brainDumpItems}
                sessionLogs={state.sessionLogs}
                referenceTimestamp={nowTimestamp}
              />
            )}

            {state.onboardingCompleted && activeTab === "settings" && (
              <SettingsView
                settings={state.settings}
                deferredInstallPrompt={deferredInstallPrompt}
                isStandalonePwa={isStandalonePwa}
                onUpdateSettings={handleUpdateSettings}
                onInstallPwa={() => void handleInstallPwa()}
                onResetAllData={() => {
                  handleStopMusic();
                  setState(createInitialAppState());
                }}
              />
            )}
          </main>

          <footer className="px-4 py-3 text-center text-xs text-[#9CA1AB]">{dict.footerNote}</footer>
        </div>

        {state.onboardingCompleted && <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />}

        {showFullScreenLock && (
          <LockScreenOverlay
            clockHHMM={clockHHMM}
            bedtimeStart={state.settings.bedtimeStart}
            bedtimeEnd={state.settings.bedtimeEnd}
            bolosCount={state.bolosCount}
            lockedApps={state.settings.lockedApps}
            hadEscapeWarning={hadEscapeWarning}
            musicPresets={state.musicPresets}
            selectedMusicId={state.selectedMusicId}
            isMusicPlaying={isMusicPlaying}
            musicRemainingSeconds={musicRemainingSeconds}
            musicTotalSeconds={musicTotalSeconds}
            musicTimerFinished={musicTimerFinished}
            onSelectMusicPreset={handleSelectMusicPreset}
            onStartMusic={handleStartMusic}
            onStopMusic={handleStopMusic}
            onChangeMusicTimer={handleChangeMusicTimer}
            onAddMusicPreset={handleAddMusicPreset}
            onDeleteMusicPreset={handleDeleteMusicPreset}
            brainDumpItems={state.brainDumpItems}
            onAddBrainDump={handleAddBrainDump}
            onToggleBrainDump={handleToggleBrainDump}
            onDeleteBrainDump={handleDeleteBrainDump}
            onClearCompletedBrainDump={handleClearCompletedBrainDump}
            onRequestEmergencyUnlock={(app) => handleSocialAppAction(app)}
            onCompleteDisciplinedNight={handleCompleteDisciplinedNight}
          />
        )}

        {challengeModalOpen && (
          <ChallengeGateModal
            bolosCount={state.bolosCount}
            unlockGrantMinutes={state.settings.unlockGrantMinutes}
            targetApp={targetSocialApp}
            onGiveUpAndSleep={handleGiveUpChallengeAndSleep}
            onCompletedAllChallenges={handleCompletedAllChallenges}
          />
        )}
      </div>
    </I18nProvider>
  );
}
