"use client";

import React, { memo, useCallback, useMemo } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { BrainDumpCategory, BrainDumpItem, MusicPreset, SocialAppId } from "@/lib/types";
import { SOCIAL_APP_NAMES } from "@/lib/utils/social-apps";
import { BrainDumpSection } from "./brain-dump-section";
import { MusicPlayerSection } from "./music-player-section";
import { SocialPlatformIcon } from "./social-platform-icon";
import { SystemVectorIcon } from "./system-vector-icon";

interface SleepSchedulePanelProps {
  bedtimeStart: string;
  bedtimeEnd: string;
  requiredChallenges: number;
  hoursUntilBedtime: number;
  minutesUntilBedtime: number;
  isNightRestrictionActive: boolean;
  isTemporarilyUnlocked: boolean;
  temporaryUnlockCountdown: string | null;
  lockedApps: SocialAppId[];
  musicPresets: MusicPreset[];
  selectedMusicId: string;
  isMusicPlaying: boolean;
  musicRemainingSeconds: number;
  musicTotalSeconds: number;
  musicTimerFinished: boolean;
  brainDumpItems: BrainDumpItem[];
  onActivateSleepLock: () => void;
  onSocialAppAction: (appId: SocialAppId) => void;
  onSelectMusicPreset: (id: string) => void;
  onStartMusic: (durationMinutes: number) => void;
  onStopMusic: () => void;
  onChangeMusicTimer: (minutes: number) => void;
  onAddMusicPreset: (preset: MusicPreset) => void;
  onDeleteMusicPreset: (id: string) => void;
  onAddBrainDump: (text: string, category: BrainDumpCategory) => void;
  onToggleBrainDump: (id: string) => void;
  onDeleteBrainDump: (id: string) => void;
  onClearCompletedBrainDump: () => void;
}

export const SleepSchedulePanel = memo(function SleepSchedulePanel({
  bedtimeStart,
  bedtimeEnd,
  requiredChallenges,
  hoursUntilBedtime,
  minutesUntilBedtime,
  isNightRestrictionActive,
  isTemporarilyUnlocked,
  temporaryUnlockCountdown,
  lockedApps,
  musicPresets,
  selectedMusicId,
  isMusicPlaying,
  musicRemainingSeconds,
  musicTotalSeconds,
  musicTimerFinished,
  brainDumpItems,
  onActivateSleepLock,
  onSocialAppAction,
  onSelectMusicPreset,
  onStartMusic,
  onStopMusic,
  onChangeMusicTimer,
  onAddMusicPreset,
  onDeleteMusicPreset,
  onAddBrainDump,
  onToggleBrainDump,
  onDeleteBrainDump,
  onClearCompletedBrainDump,
}: SleepSchedulePanelProps) {
  const { t, format } = useI18n();

  const gateCountLabel = useMemo(() => format(t.status.gateCount, { count: requiredChallenges }), [format, requiredChallenges, t]);
  const scheduleStatusText = useMemo(
    () =>
      isNightRestrictionActive
        ? t.sleepView.activeNow
        : format(t.sleepView.startsIn, {
            hours: hoursUntilBedtime,
            mins: minutesUntilBedtime,
          }),
    [format, hoursUntilBedtime, isNightRestrictionActive, minutesUntilBedtime, t],
  );

  const tempOpenBannerText = useMemo(() => (temporaryUnlockCountdown ? format(t.sleepView.tempOpenNotice, { time: temporaryUnlockCountdown }) : null), [format, t, temporaryUnlockCountdown]);
  const lockedNow = useMemo(() => isNightRestrictionActive && !isTemporarilyUnlocked, [isNightRestrictionActive, isTemporarilyUnlocked]);

  const handleSocialAppButtonClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const appId = e.currentTarget.dataset.appId as SocialAppId | undefined;
      if (appId) onSocialAppAction(appId);
    },
    [onSocialAppAction],
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-[-0.03em] text-primary">{t.sleepView.pageTitle}</h1>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <section className="rounded-lg border border-subtle bg-card p-4 shadow-brand space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-secondary">{t.sleepView.windowLabel}</span>
              <span className="rounded-sm bg-chip px-2 py-0.5 font-mono text-xs font-medium text-accent">{gateCountLabel}</span>
            </div>

            <div>
              <p className="font-mono text-2xl font-semibold tracking-[-0.03em] text-primary">
                {bedtimeStart} - {bedtimeEnd}
              </p>
              <p className="mt-0.5 text-xs text-secondary">{scheduleStatusText}</p>
            </div>

            {isTemporarilyUnlocked && tempOpenBannerText && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2">
                <span className="text-xs text-warning">{tempOpenBannerText}</span>
                <button type="button" onClick={onActivateSleepLock} className="h-8.5 rounded-md bg-warning px-3 text-xs font-semibold text-inverse">
                  {t.sleepView.relockBtn}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onActivateSleepLock}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand transition-colors duration-100 hover:bg-brand-hover active:bg-brand-active"
            >
              <SystemVectorIcon name="lock" className="h-4 w-4" />
              <span>{t.sleepView.lockNowBtn}</span>
            </button>
          </section>

          <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-primary">{t.sleepView.appsTitle}</h2>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {lockedApps.map((appId) => (
                <button
                  key={appId}
                  type="button"
                  data-app-id={appId}
                  onClick={handleSocialAppButtonClick}
                  className="flex min-h-10 items-center justify-between gap-2 rounded-md border border-control bg-canvas px-3 py-1.5 text-xs font-medium text-primary transition-colors duration-100 hover:border-primary active:bg-elevated"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <SocialPlatformIcon appId={appId} className="h-4 w-4 shrink-0 text-accent" />
                    <span className="truncate">{SOCIAL_APP_NAMES[appId]}</span>
                  </span>
                  {lockedNow ? (
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-danger">
                      <SystemVectorIcon name="lock" className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.sleepView.lockedBadge}</span>
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-success">
                      <SystemVectorIcon name="unlock" className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.sleepView.openBadge}</span>
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <MusicPlayerSection
            presets={musicPresets}
            selectedId={selectedMusicId}
            isPlaying={isMusicPlaying}
            remainingSeconds={musicRemainingSeconds}
            totalTimerSeconds={musicTotalSeconds}
            timerJustFinished={musicTimerFinished}
            onSelectPreset={onSelectMusicPreset}
            onStartPlayback={onStartMusic}
            onStopPlayback={onStopMusic}
            onChangeTimerDuration={onChangeMusicTimer}
            onAddPreset={onAddMusicPreset}
            onDeletePreset={onDeleteMusicPreset}
          />

          <BrainDumpSection items={brainDumpItems} onAddItem={onAddBrainDump} onToggleItem={onToggleBrainDump} onDeleteItem={onDeleteBrainDump} onClearCompleted={onClearCompletedBrainDump} />
        </div>
      </div>
    </div>
  );
});
