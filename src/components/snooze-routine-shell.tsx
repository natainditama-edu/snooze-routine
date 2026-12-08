"use client";

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ServerBootstrapData } from "@/lib/ai/server-bootstrap";
import { I18nProvider, getDictionary } from "@/lib/i18n/context";
import { initializeDeviceSessionAction, linkDeviceBySyncCodeAction, pullCloudStateAction, saveCloudStateAction } from "@/lib/storage/sync-actions";
import type { AppSettings, BrainDumpCategory, Locale, MusicPreset, NavTab, PersistedAppState, SessionLogEntry, SocialAppId } from "@/lib/types";
import { getNativeDeviceIdentifier, startNativeLockEnforcement, stopNativeLockEnforcement, subscribeNativeAppIntercept } from "@/lib/utils/capacitor-bridge";
import { HTML_LANG_MAP, persistLocaleCookie } from "@/lib/utils/locale-detection";
import { MellowSynthEngine, parseMusicUrl } from "@/lib/utils/music-player";
import { acquireScreenWakeLock, dispatchPwaNotification, registerSnoozeServiceWorker, type WakeLockController } from "@/lib/utils/pwa-client";
import { getRequiredChallengeCount, upsertDailyRecord } from "@/lib/utils/sleep-metrics";
import { SOCIAL_APP_NAMES, SOCIAL_APP_URLS } from "@/lib/utils/social-apps";
import { createInitialAppState } from "@/lib/utils/state-storage";
import { formatClockTime, formatLocalDateKey, formatRemainingMilliseconds, getMinutesUntilBedtime, isWithinBedtime } from "@/lib/utils/time-format";
import { AppSettingsView } from "./app-settings-view";
import { AppTopHeader } from "./app-top-header";
import { ChallengeGateModal } from "./challenge-gate-modal";
import { DeviceOnboardingView } from "./device-onboarding-view";
import { LockScreenOverlay } from "./lock-screen-overlay";
import { PrimaryBottomNav } from "./primary-bottom-nav";
import { SleepSchedulePanel } from "./sleep-schedule-panel";
import { SleepStatsView } from "./sleep-stats-view";
import { SystemVectorIcon } from "./system-vector-icon";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface SnoozeRoutineShellProps {
  bootstrap: ServerBootstrapData;
}

export const SnoozeRoutineShell = memo(function SnoozeRoutineShell({ bootstrap }: SnoozeRoutineShellProps) {
  const [state, setState] = useState<PersistedAppState>(
    () =>
      bootstrap.initialCloudState ??
      createInitialAppState({
        initialLocale: bootstrap.initialLocale,
        defaultMusicPresets: bootstrap.defaultMusicPresets,
        defaultLockedApps: bootstrap.defaultLockedApps,
      }),
  );

  const [hydrated, setHydrated] = useState<boolean>(false);
  const [cloudSyncReady, setCloudSyncReady] = useState<boolean>(bootstrap.cloudSyncReady);
  const [syncCode, setSyncCode] = useState<string | null>(bootstrap.initialSyncCode);
  const [activeTab, setActiveTab] = useState<NavTab>(bootstrap.initialTab);

  const [nowTimestamp, setNowTimestamp] = useState<number>(bootstrap.serverNowTimestamp);
  const [todayDateKey, setTodayDateKey] = useState<string>("");
  const [clockTime, setClockTime] = useState<string>("--:--:--");
  const [nowMinutesOfDay, setNowMinutesOfDay] = useState<number>(22 * 60);

  const [challengeModalOpen, setChallengeModalOpen] = useState<boolean>(false);
  const [targetSocialApp, setTargetSocialApp] = useState<SocialAppId | null>(null);
  const [showEscapeViolationAlert, setShowEscapeViolationAlert] = useState<boolean>(false);
  const [hadEscapeWarning, setHadEscapeWarning] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");

  const synthRef = useRef<MellowSynthEngine | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [musicRemainingSeconds, setMusicRemainingSeconds] = useState<number>(0);
  const [musicTotalSeconds, setMusicTotalSeconds] = useState<number>(() => (bootstrap.initialCloudState?.settings.defaultSleepTimerMinutes ?? 30) * 60);
  const [musicTimerFinished, setMusicTimerFinished] = useState<boolean>(false);

  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalonePwa, setIsStandalonePwa] = useState<boolean>(false);

  const hiddenStartedAtRef = useRef<number | null>(null);
  const lastNativeInterceptAtRef = useRef<number>(0);
  const lockEnteredNightWindowRef = useRef<boolean>(false);
  const lastAutoUnlockDateRef = useRef<string>("");
  const cloudSyncTimerRef = useRef<number | null>(null);
  const cloudSessionReadyRef = useRef<boolean>(bootstrap.hasDeviceCookie && Boolean(bootstrap.initialSyncCode));
  const lastCloudUpdatedAtRef = useRef<number>(bootstrap.initialCloudUpdatedAt ?? 0);
  const skipNextCloudSaveRef = useRef<boolean>(true);
  const isSavingCloudRef = useRef<boolean>(false);
  const lastLockSignatureRef = useRef<string>(`${state.onboardingCompleted}|${state.isLockActive}|${state.unlockedUntilTimestamp}|${state.bolosCount}`);
  const wakeLockRef = useRef<WakeLockController | null>(null);
  const dict = useMemo(() => getDictionary(state.locale), [state.locale]);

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
      const dateKey = formatLocalDateKey(now);

      setNowTimestamp(ts);
      setTodayDateKey((prev) => (prev === dateKey ? prev : dateKey));
      setClockTime(formatClockTime(now));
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
      updateClock();
      setHydrated(true);

      if (window.matchMedia("(display-mode: standalone)").matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true) {
        setIsStandalonePwa(true);
      }

      if (!bootstrap.hasDeviceCookie || !bootstrap.initialSyncCode) {
        void (async () => {
          const nativeAndroidId = await getNativeDeviceIdentifier();
          const session = await initializeDeviceSessionAction(nativeAndroidId ?? undefined);

          cloudSessionReadyRef.current = true;
          setCloudSyncReady(session.cloudSyncReady);
          if (session.syncCode) {
            setSyncCode(session.syncCode);
          }

          if (session.cloudState) {
            lastCloudUpdatedAtRef.current = session.updatedAt ?? Date.now();
            skipNextCloudSaveRef.current = true;
            setState(session.cloudState);
            setMusicTotalSeconds(session.cloudState.settings.defaultSleepTimerMinutes * 60);
          }
        })();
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
  }, [bootstrap.hasDeviceCookie, bootstrap.initialSyncCode]);

  useEffect(() => {
    if (!hydrated) return;
    persistLocaleCookie(state.locale);

    if (typeof document !== "undefined") {
      document.documentElement.lang = HTML_LANG_MAP[state.locale];
      document.title = dict.metadata.titleDefault;
    }

    const nextLockSignature = `${state.onboardingCompleted}|${state.isLockActive}|${state.unlockedUntilTimestamp}|${state.bolosCount}`;
    const isCriticalStateChange = nextLockSignature !== lastLockSignatureRef.current;
    lastLockSignatureRef.current = nextLockSignature;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    if (!cloudSyncReady || !cloudSessionReadyRef.current) return;
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }

    const pushStateToCloud = () => {
      isSavingCloudRef.current = true;
      void saveCloudStateAction(state)
        .then((res) => {
          if (res.ok) {
            lastCloudUpdatedAtRef.current = res.updatedAt;
          }
          if (res.syncCode) {
            setSyncCode(res.syncCode);
          }
        })
        .finally(() => {
          isSavingCloudRef.current = false;
        });
    };

    if (isCriticalStateChange) {
      pushStateToCloud();
      return;
    }

    cloudSyncTimerRef.current = window.setTimeout(pushStateToCloud, 350);

    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, [state, hydrated, dict.metadata.titleDefault, cloudSyncReady]);

  useEffect(() => {
    if (!hydrated || !cloudSyncReady) return;

    const pullLatestFromCloud = () => {
      if (!cloudSessionReadyRef.current || isSavingCloudRef.current || document.visibilityState !== "visible") {
        return;
      }

      void pullCloudStateAction(lastCloudUpdatedAtRef.current).then((res) => {
        if (res.syncCode) {
          setSyncCode(res.syncCode);
        }

        if (res.ok && res.changed && res.cloudState) {
          lastCloudUpdatedAtRef.current = res.updatedAt ?? Date.now();
          skipNextCloudSaveRef.current = true;
          setNowTimestamp(Date.now());
          setState(res.cloudState);
          setMusicTotalSeconds(res.cloudState.settings.defaultSleepTimerMinutes * 60);
        }
      });
    };

    const pollInterval = window.setInterval(pullLatestFromCloud, 5000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        pullLatestFromCloud();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", pullLatestFromCloud);

    return () => {
      window.clearInterval(pollInterval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", pullLatestFromCloud);
    };
  }, [cloudSyncReady, hydrated]);

  const appendLog = useCallback((kind: SessionLogEntry["kind"], detail: string) => {
    const timestampSnapshot = formatClockTime(new Date());

    setState((prev) => {
      const nextNum = prev.sessionLogs.length + 1;
      const entry: SessionLogEntry = {
        id: `log-${Date.now()}`,
        code: `LOG-${String(nextNum).padStart(2, "0")}`,
        kind,
        timestamp: timestampSnapshot,
        detail,
      };

      return {
        ...prev,
        sessionLogs: [entry, ...prev.sessionLogs].slice(0, 30),
      };
    });
  }, []);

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
  }, [isMusicPlaying, state.musicPresets, state.selectedMusicId, appendLog, dict]);

  const isTemporarilyUnlocked = useMemo(() => state.unlockedUntilTimestamp !== null && nowTimestamp < state.unlockedUntilTimestamp, [nowTimestamp, state.unlockedUntilTimestamp]);
  const temporaryUnlockCountdown = useMemo(() => {
    if (!isTemporarilyUnlocked || state.unlockedUntilTimestamp === null) {
      return null;
    }

    return formatRemainingMilliseconds(state.unlockedUntilTimestamp - nowTimestamp);
  }, [isTemporarilyUnlocked, nowTimestamp, state.unlockedUntilTimestamp]);

  const inScheduledNightWindow = useMemo(
    () => (hydrated ? isWithinBedtime(nowMinutesOfDay, state.settings.bedtimeStart, state.settings.bedtimeEnd) : false),
    [hydrated, nowMinutesOfDay, state.settings.bedtimeEnd, state.settings.bedtimeStart],
  );

  const isNightRestrictionActive = useMemo(() => state.isLockActive || inScheduledNightWindow, [inScheduledNightWindow, state.isLockActive]);
  const showFullScreenLock = useMemo(() => state.onboardingCompleted && state.isLockActive && !isTemporarilyUnlocked, [isTemporarilyUnlocked, state.isLockActive, state.onboardingCompleted]);

  const statsReferenceTimestamp = useMemo(() => {
    if (!todayDateKey) return 0;
    const [y, m, d] = todayDateKey.split("-").map(Number);

    if (!y || !m || !d) return 0;
    return new Date(y, m - 1, d, 12, 0, 0).getTime();
  }, [todayDateKey]);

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
    if (!showFullScreenLock && !challengeModalOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.documentElement.style.overscrollBehavior;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overscrollBehavior = prevOverscroll;
    };
  }, [challengeModalOpen, showFullScreenLock]);

  useEffect(() => {
    if (!hydrated) return;

    if (!showFullScreenLock) {
      void stopNativeLockEnforcement();
      return;
    }

    void startNativeLockEnforcement(state.settings.lockedApps, dict.lockOverlay.title, dict.lockOverlay.guardNote);
  }, [dict.lockOverlay.guardNote, dict.lockOverlay.title, hydrated, showFullScreenLock, state.settings.lockedApps]);

  useEffect(() => {
    let cleanup: (() => void) | null = null;
    let active = true;

    void subscribeNativeAppIntercept((event) => {
      if (!active) return;
      const now = Date.now();
      if (now - lastNativeInterceptAtRef.current < 3000) return;
      lastNativeInterceptAtRef.current = now;

      const dateKey = formatLocalDateKey(new Date());
      const blockedLabel = event.appId !== "unknown" ? SOCIAL_APP_NAMES[event.appId] : event.packageName;

      setState((prev) => ({
        ...prev,
        bolosCount: prev.bolosCount + 1,
        currentStreak: 0,
        dailyRecords: upsertDailyRecord(prev.dailyRecords, dateKey, {
          onTime: false,
          bolosDelta: 1,
          savedDelta: 0,
        }),
      }));

      appendLog("escape_violation", `${dict.sleepView.escapeAlertTitle}: ${blockedLabel}`);
      setHadEscapeWarning(true);
      setShowEscapeViolationAlert(true);
    }).then((unsub) => {
      if (!active) {
        unsub?.();
        return;
      }
      cleanup = unsub;
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [appendLog, dict.sleepView.escapeAlertTitle]);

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
          const dateKey = formatLocalDateKey(new Date());

          setState((prev) => ({
            ...prev,
            bolosCount: prev.bolosCount + 1,
            currentStreak: 0,
            dailyRecords: upsertDailyRecord(prev.dailyRecords, dateKey, {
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
  }, [showFullScreenLock, challengeModalOpen, appendLog, dict]);

  const handleSetLocale = useCallback((nextLocale: Locale) => {
    persistLocaleCookie(nextLocale);
    setState((prev) => ({ ...prev, locale: nextLocale }));
  }, []);

  const handleDismissEscapeAlert = useCallback(() => {
    setShowEscapeViolationAlert(false);
  }, []);

  const handleActivateSleepLock = useCallback(() => {
    setHadEscapeWarning(false);
    setState((prev) => ({
      ...prev,
      isLockActive: true,
      unlockedUntilTimestamp: null,
    }));

    if (state.settings.autoStartMusicOnLock && !isMusicPlaying) {
      handleStartMusic(state.settings.defaultSleepTimerMinutes);
    }
  }, [handleStartMusic, isMusicPlaying, state.settings.autoStartMusicOnLock, state.settings.defaultSleepTimerMinutes]);

  const handleSocialAppAction = useCallback(
    (appId: SocialAppId | null) => {
      if (!isNightRestrictionActive || isTemporarilyUnlocked) {
        if (appId && typeof window !== "undefined") {
          window.open(SOCIAL_APP_URLS[appId], "_blank", "noopener,noreferrer");
        }
        return;
      }

      setTargetSocialApp(appId);
      setChallengeModalOpen(true);
    },
    [isNightRestrictionActive, isTemporarilyUnlocked],
  );

  const handleSchedulePanelAppAction = useCallback(
    (appId: SocialAppId) => {
      handleSocialAppAction(appId);
    },
    [handleSocialAppAction],
  );

  const handleGiveUpChallengeAndSleep = useCallback(
    (stepReached: number) => {
      setChallengeModalOpen(false);
      setTargetSocialApp(null);

      const dateKey = formatLocalDateKey(new Date());
      setState((prev) => ({
        ...prev,
        totalSavedMinutes: prev.totalSavedMinutes + 30,
        dailyRecords: upsertDailyRecord(prev.dailyRecords, dateKey, {
          onTime: true,
          bolosDelta: 0,
          savedDelta: 30,
        }),
      }));

      appendLog("challenge_aborted_saved", `${dict.stats.logKinds.challenge_aborted_saved} (#${stepReached})`);
      showToast(dict.challenges.resistedToast);
    },
    [appendLog, dict, showToast],
  );

  const handleCompletedAllChallenges = useCallback(
    (totalCompleted: number) => {
      setChallengeModalOpen(false);
      const grantMs = state.settings.unlockGrantMinutes * 60 * 1000;
      const unlockedApp = targetSocialApp;
      const appLabel = unlockedApp ? SOCIAL_APP_NAMES[unlockedApp] : dict.status.tempOpen;
      const dateKey = formatLocalDateKey(new Date());

      setState((prev) => ({
        ...prev,
        bolosCount: prev.bolosCount + 1,
        currentStreak: 0,
        isLockActive: false,
        unlockedUntilTimestamp: Date.now() + grantMs,
        dailyRecords: upsertDailyRecord(prev.dailyRecords, dateKey, {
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
    },
    [appendLog, dict, state.settings.unlockGrantMinutes, targetSocialApp],
  );

  const handleCompleteDisciplinedNight = useCallback(() => {
    handleStopMusic();
    const dateKey = formatLocalDateKey(new Date());

    setState((prev) => {
      const nextStreak = prev.currentStreak + 1;
      const nextBest = Math.max(prev.bestStreak, nextStreak);

      return {
        ...prev,
        isLockActive: false,
        currentStreak: nextStreak,
        bestStreak: nextBest,
        totalSavedMinutes: prev.totalSavedMinutes + 60,
        dailyRecords: upsertDailyRecord(prev.dailyRecords, dateKey, {
          onTime: true,
          bolosDelta: 0,
          savedDelta: 60,
        }),
      };
    });

    appendLog("sleep_on_time", dict.lockOverlay.wakeSavedToast);
    showToast(dict.lockOverlay.wakeSavedToast);
  }, [appendLog, dict, handleStopMusic, showToast]);

  const wakeUpMinutesOfDay = useMemo(() => {
    const [h, m] = state.settings.bedtimeEnd.split(":").map(Number);
    return (Number.isFinite(h) ? h : 6) * 60 + (Number.isFinite(m) ? m : 0);
  }, [state.settings.bedtimeEnd]);

  useEffect(() => {
    if (!showFullScreenLock) {
      lockEnteredNightWindowRef.current = false;
      return;
    }

    if (inScheduledNightWindow) {
      lockEnteredNightWindowRef.current = true;
    }

    const reachedWakeUpMinute = nowMinutesOfDay === wakeUpMinutesOfDay;
    const exitedNightWindowAfterEntering = lockEnteredNightWindowRef.current && !inScheduledNightWindow;

    if ((reachedWakeUpMinute || exitedNightWindowAfterEntering) && todayDateKey && lastAutoUnlockDateRef.current !== todayDateKey) {
      lastAutoUnlockDateRef.current = todayDateKey;
      lockEnteredNightWindowRef.current = false;
      handleCompleteDisciplinedNight();
    }
  }, [handleCompleteDisciplinedNight, inScheduledNightWindow, nowMinutesOfDay, showFullScreenLock, todayDateKey, wakeUpMinutesOfDay]);

  const handleAddBrainDump = useCallback((text: string, category: BrainDumpCategory) => {
    const createdStamp = formatClockTime(new Date());

    setState((prev) => {
      const codeNum = prev.brainDumpItems.length + 1;
      const newItem = {
        id: `bd-${Date.now()}`,
        code: `BD-${String(codeNum).padStart(2, "0")}`,
        text,
        category,
        done: false,
        createdAt: createdStamp,
      };

      return {
        ...prev,
        brainDumpItems: [newItem, ...prev.brainDumpItems],
      };
    });
  }, []);

  const handleToggleBrainDump = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      brainDumpItems: prev.brainDumpItems.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    }));
  }, []);

  const handleDeleteBrainDump = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      brainDumpItems: prev.brainDumpItems.filter((item) => item.id !== id),
    }));
  }, []);

  const handleClearCompletedBrainDump = useCallback(() => {
    setState((prev) => ({
      ...prev,
      brainDumpItems: prev.brainDumpItems.filter((item) => !item.done),
    }));
  }, []);

  const handleSelectMusicPreset = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, selectedMusicId: id }));

      if (isMusicPlaying) {
        const mins = Math.max(1, Math.round(musicTotalSeconds / 60));
        handleStartMusic(mins, id);
      }
    },
    [handleStartMusic, isMusicPlaying, musicTotalSeconds],
  );

  const handleAddMusicPreset = useCallback((preset: MusicPreset) => {
    setState((prev) => ({
      ...prev,
      musicPresets: [preset, ...prev.musicPresets],
    }));
  }, []);

  const handleDeleteMusicPreset = useCallback((id: string) => {
    setState((prev) => {
      const filtered = prev.musicPresets.filter((p) => p.id !== id);
      const nextSelected = prev.selectedMusicId === id ? (filtered[0]?.id ?? "") : prev.selectedMusicId;

      return {
        ...prev,
        musicPresets: filtered,
        selectedMusicId: nextSelected,
      };
    });
  }, []);

  const handleChangeMusicTimer = useCallback(
    (minutes: number) => {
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
    },
    [isMusicPlaying],
  );

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const handleOnboardingScheduleChange = useCallback(
    (start: string, end: string) => {
      handleUpdateSettings({
        bedtimeStart: start,
        bedtimeEnd: end,
      });
    },
    [handleUpdateSettings],
  );

  const handleCompleteOnboarding = useCallback((notifGranted: boolean) => {
    setState((prev) => ({
      ...prev,
      onboardingCompleted: true,
      settings: {
        ...prev.settings,
        notificationsEnabled: notifGranted,
      },
    }));
  }, []);

  const handleInstallPwa = useCallback(() => {
    if (!deferredInstallPrompt) return;

    void (async () => {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredInstallPrompt(null);
        setIsStandalonePwa(true);
      }
    })();
  }, [deferredInstallPrompt]);

  const handleLinkSyncCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; errorCode?: string }> => {
      const res = await linkDeviceBySyncCodeAction(rawCode);
      if (res.ok) {
        cloudSessionReadyRef.current = true;
        if (res.syncCode) {
          setSyncCode(res.syncCode);
        }

        if (res.cloudState) {
          lastCloudUpdatedAtRef.current = res.updatedAt ?? Date.now();
          skipNextCloudSaveRef.current = true;
          setNowTimestamp(Date.now());
          setChallengeModalOpen(false);
          setTargetSocialApp(null);
          persistLocaleCookie(res.cloudState.locale);
          setState(res.cloudState);
          setMusicTotalSeconds(res.cloudState.settings.defaultSleepTimerMinutes * 60);
        }

        showToast(dict.settings.linkSuccess);
        return { ok: true };
      }

      return { ok: false, errorCode: res.errorCode };
    },
    [dict.settings.linkSuccess, showToast],
  );

  const handleResetAllData = useCallback(() => {
    handleStopMusic();
    setChallengeModalOpen(false);
    setTargetSocialApp(null);

    const freshState = createInitialAppState({
      initialLocale: state.locale,
      defaultMusicPresets: bootstrap.defaultMusicPresets,
      defaultLockedApps: bootstrap.defaultLockedApps,
    });

    setState(freshState);
  }, [bootstrap.defaultLockedApps, bootstrap.defaultMusicPresets, handleStopMusic, state.locale]);

  const requiredChallenges = useMemo(() => getRequiredChallengeCount(state.bolosCount), [state.bolosCount]);
  const bedtimeCountdown = useMemo(() => {
    const minsUntil = getMinutesUntilBedtime(nowMinutesOfDay, state.settings.bedtimeStart);

    return {
      hours: Math.floor(minsUntil / 60),
      minutes: minsUntil % 60,
    };
  }, [nowMinutesOfDay, state.settings.bedtimeStart]);

  const layoutContainerClassName = useMemo(
    () => `mx-auto flex min-h-dvh w-full max-w-xl flex-col md:max-w-4xl ${state.onboardingCompleted ? "pb-24" : "pb-6"} ${showFullScreenLock ? "hidden" : ""}`,
    [showFullScreenLock, state.onboardingCompleted],
  );

  return (
    <I18nProvider locale={state.locale} setLocale={handleSetLocale}>
      <div className="min-h-dvh bg-canvas text-primary">
        <div className={layoutContainerClassName}>
          <AppTopHeader clockTime={clockTime} />

          {toastMessage && (
            <div role="status" className="mx-4 mt-3 rounded-md border border-success bg-success/15 px-3 py-2 text-xs font-medium text-success">
              {toastMessage}
            </div>
          )}

          {showEscapeViolationAlert && (
            <div role="alert" className="mx-4 mt-3 rounded-lg border border-danger bg-danger/15 p-3">
              <div className="flex items-start gap-2.5">
                <SystemVectorIcon name="alert-triangle" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <div className="flex-1 space-y-1.5">
                  <p className="text-xs font-semibold text-danger">{dict.sleepView.escapeAlertTitle}</p>
                  <p className="text-xs leading-relaxed text-primary">{dict.sleepView.escapeAlertBody}</p>
                  <button type="button" onClick={handleDismissEscapeAlert} className="h-9 rounded-md border border-danger bg-card px-3 text-xs font-medium text-primary">
                    {dict.sleepView.dismissBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 px-4 py-4">
            {!state.onboardingCompleted ? (
              <DeviceOnboardingView
                bedtimeStart={state.settings.bedtimeStart}
                bedtimeEnd={state.settings.bedtimeEnd}
                onChangeSchedule={handleOnboardingScheduleChange}
                onCompleteOnboarding={handleCompleteOnboarding}
              />
            ) : (
              activeTab === "sleep" && (
                <SleepSchedulePanel
                  bedtimeStart={state.settings.bedtimeStart}
                  bedtimeEnd={state.settings.bedtimeEnd}
                  requiredChallenges={requiredChallenges}
                  hoursUntilBedtime={bedtimeCountdown.hours}
                  minutesUntilBedtime={bedtimeCountdown.minutes}
                  isNightRestrictionActive={isNightRestrictionActive}
                  isTemporarilyUnlocked={isTemporarilyUnlocked}
                  temporaryUnlockCountdown={temporaryUnlockCountdown}
                  lockedApps={state.settings.lockedApps}
                  musicPresets={state.musicPresets}
                  selectedMusicId={state.selectedMusicId}
                  isMusicPlaying={isMusicPlaying}
                  musicRemainingSeconds={musicRemainingSeconds}
                  musicTotalSeconds={musicTotalSeconds}
                  musicTimerFinished={musicTimerFinished}
                  brainDumpItems={state.brainDumpItems}
                  onActivateSleepLock={handleActivateSleepLock}
                  onSocialAppAction={handleSchedulePanelAppAction}
                  onSelectMusicPreset={handleSelectMusicPreset}
                  onStartMusic={handleStartMusic}
                  onStopMusic={handleStopMusic}
                  onChangeMusicTimer={handleChangeMusicTimer}
                  onAddMusicPreset={handleAddMusicPreset}
                  onDeleteMusicPreset={handleDeleteMusicPreset}
                  onAddBrainDump={handleAddBrainDump}
                  onToggleBrainDump={handleToggleBrainDump}
                  onDeleteBrainDump={handleDeleteBrainDump}
                  onClearCompletedBrainDump={handleClearCompletedBrainDump}
                />
              )
            )}

            {state.onboardingCompleted && activeTab === "stats" && (
              <SleepStatsView
                currentStreak={state.currentStreak}
                bestStreak={state.bestStreak}
                bolosCount={state.bolosCount}
                totalSavedMinutes={state.totalSavedMinutes}
                dailyRecords={state.dailyRecords}
                brainDumpItems={state.brainDumpItems}
                sessionLogs={state.sessionLogs}
                referenceTimestamp={statsReferenceTimestamp}
              />
            )}

            {state.onboardingCompleted && activeTab === "settings" && (
              <AppSettingsView
                settings={state.settings}
                serverKeysCount={bootstrap.serverKeysCount}
                canInstallPwa={deferredInstallPrompt !== null}
                isStandalonePwa={isStandalonePwa}
                cloudSyncReady={cloudSyncReady}
                syncCode={syncCode}
                onUpdateSettings={handleUpdateSettings}
                onInstallPwa={handleInstallPwa}
                onLinkSyncCode={handleLinkSyncCode}
                onResetAllData={handleResetAllData}
              />
            )}
          </main>

          <footer className="px-4 py-3 text-center text-xs text-secondary">{dict.footerNote}</footer>
        </div>

        {state.onboardingCompleted && <PrimaryBottomNav activeTab={activeTab} onChangeTab={setActiveTab} />}

        {showFullScreenLock && (
          <LockScreenOverlay
            clockTime={clockTime}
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
            onRequestEmergencyUnlock={handleSocialAppAction}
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
});
