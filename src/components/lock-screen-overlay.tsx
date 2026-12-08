"use client";

import React, { memo, useCallback, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { BrainDumpCategory, BrainDumpItem, MusicPreset, SocialAppId } from "@/lib/types";
import { getRequiredChallengeCount } from "@/lib/utils/sleep-metrics";
import { SOCIAL_APP_NAMES } from "@/lib/utils/social-apps";
import { BrainDumpSection } from "./brain-dump-section";
import { BrandLogoMark } from "./brand-logo-mark";
import { MusicPlayerSection } from "./music-player-section";
import { SocialPlatformIcon } from "./social-platform-icon";
import { SystemVectorIcon } from "./system-vector-icon";

type OverlayTabId = "music" | "notes" | "apps";

interface LockScreenOverlayProps {
  clockTime: string;
  bedtimeStart: string;
  bedtimeEnd: string;
  bolosCount: number;
  lockedApps: SocialAppId[];
  hadEscapeWarning: boolean;
  musicPresets: MusicPreset[];
  selectedMusicId: string;
  isMusicPlaying: boolean;
  musicRemainingSeconds: number;
  musicTotalSeconds: number;
  musicTimerFinished: boolean;
  onSelectMusicPreset: (id: string) => void;
  onStartMusic: (mins: number) => void;
  onStopMusic: () => void;
  onChangeMusicTimer: (mins: number) => void;
  onAddMusicPreset: (preset: MusicPreset) => void;
  onDeleteMusicPreset: (id: string) => void;
  brainDumpItems: BrainDumpItem[];
  onAddBrainDump: (text: string, cat: BrainDumpCategory) => void;
  onToggleBrainDump: (id: string) => void;
  onDeleteBrainDump: (id: string) => void;
  onClearCompletedBrainDump: () => void;
  onRequestEmergencyUnlock: (targetApp: SocialAppId | null) => void;
}

export const LockScreenOverlay = memo(function LockScreenOverlay({
  clockTime,
  bedtimeStart,
  bedtimeEnd,
  bolosCount,
  lockedApps,
  hadEscapeWarning,
  musicPresets,
  selectedMusicId,
  isMusicPlaying,
  musicRemainingSeconds,
  musicTotalSeconds,
  musicTimerFinished,
  onSelectMusicPreset,
  onStartMusic,
  onStopMusic,
  onChangeMusicTimer,
  onAddMusicPreset,
  onDeleteMusicPreset,
  brainDumpItems,
  onAddBrainDump,
  onToggleBrainDump,
  onDeleteBrainDump,
  onClearCompletedBrainDump,
  onRequestEmergencyUnlock,
}: LockScreenOverlayProps) {
  const { t, format } = useI18n();
  const [innerTab, setInnerTab] = useState<OverlayTabId>("music");

  const requiredChallenges = useMemo(() => getRequiredChallengeCount(bolosCount), [bolosCount]);
  const tabs = useMemo<Array<{ id: OverlayTabId; label: string }>>(
    () => [
      { id: "music", label: t.lockOverlay.tabMusic },
      { id: "notes", label: t.lockOverlay.tabNotes },
      { id: "apps", label: t.lockOverlay.tabApps },
    ],
    [t],
  );

  const gateCountLabel = useMemo(
    () =>
      format(t.status.gateCount, {
        count: requiredChallenges,
      }),
    [format, requiredChallenges, t],
  );

  const autoUnlockNoticeLabel = useMemo(
    () =>
      format(t.lockOverlay.autoUnlockNotice, {
        time: bedtimeEnd,
      }),
    [bedtimeEnd, format, t],
  );

  const handleTabClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTab = e.currentTarget.dataset.tabId as OverlayTabId | undefined;
    if (nextTab) setInnerTab(nextTab);
  }, []);

  const handleAppEmergencyClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const appId = e.currentTarget.dataset.appId as SocialAppId | undefined;
      if (appId) onRequestEmergencyUnlock(appId);
    },
    [onRequestEmergencyUnlock],
  );

  const handleGeneralEmergencyClick = useCallback(() => {
    onRequestEmergencyUnlock(null);
  }, [onRequestEmergencyUnlock]);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="sleep-lock-heading" className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-canvas text-primary">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-between px-4 py-6">
        <div className="space-y-4">
          <div className="rounded-xl border border-subtle bg-card p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <BrandLogoMark className="h-8 w-8 shrink-0 rounded-md" />
                <p className="font-mono text-2xl font-semibold tabular-nums tracking-[-0.03em] text-primary sm:text-3xl">{clockTime}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="font-mono text-xs text-secondary">
                  {bedtimeStart} - {bedtimeEnd}
                </span>
                <span className="rounded-sm bg-chip px-2 py-0.5 font-mono text-xs font-medium text-accent">{gateCountLabel}</span>
              </div>
            </div>

            <h1 id="sleep-lock-heading" className="text-lg font-semibold tracking-[-0.02em] text-primary">
              {t.lockOverlay.title}
            </h1>
            <p className="text-xs leading-relaxed text-secondary">{t.lockOverlay.guardNote}</p>

            {hadEscapeWarning && (
              <div role="alert" className="flex items-start gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2 text-xs text-warning">
                <SystemVectorIcon name="alert-triangle" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t.lockOverlay.escapeWarning}</span>
              </div>
            )}
          </div>

          <div role="tablist" className="grid grid-cols-3 gap-2 rounded-lg border border-subtle bg-card p-1.5">
            {tabs.map((tab) => {
              const active = innerTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-tab-id={tab.id}
                  aria-selected={active}
                  onClick={handleTabClick}
                  className={`h-9 rounded-md text-xs font-medium transition-colors duration-100 ${
                    active ? "border border-accent bg-brand/20 text-primary" : "border border-transparent text-secondary hover:text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {innerTab === "music" && (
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
          )}

          {innerTab === "notes" && (
            <BrainDumpSection items={brainDumpItems} onAddItem={onAddBrainDump} onToggleItem={onToggleBrainDump} onDeleteItem={onDeleteBrainDump} onClearCompleted={onClearCompletedBrainDump} />
          )}

          {innerTab === "apps" && (
            <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
              <h2 className="text-base font-semibold text-primary">{t.sleepView.appsTitle}</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {lockedApps.map((appId) => (
                  <button
                    key={appId}
                    type="button"
                    data-app-id={appId}
                    onClick={handleAppEmergencyClick}
                    className="flex min-h-10 items-center justify-between rounded-lg border border-control-card bg-canvas px-3 py-2 text-left transition-colors duration-100 hover:border-danger active:bg-elevated"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-primary">
                      <SocialPlatformIcon appId={appId} className="h-4 w-4 text-accent" />
                      <span>{SOCIAL_APP_NAMES[appId]}</span>
                    </span>
                    <SystemVectorIcon name="lock" className="h-4 w-4 text-danger" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="mt-6 space-y-2.5 border-t border-subtle pt-4">
          <div className="flex items-center justify-center gap-2 rounded-md border border-subtle bg-card px-3 py-2.5 text-center text-xs font-medium text-secondary">
            <SystemVectorIcon name="moon-lock" className="h-4 w-4 shrink-0 text-accent" />
            <span>{autoUnlockNoticeLabel}</span>
          </div>

          <button
            type="button"
            onClick={handleGeneralEmergencyClick}
            className="min-h-10 w-full rounded-md border border-control-card bg-card px-4 text-xs font-medium text-primary transition-colors duration-100 hover:border-danger hover:text-danger"
          >
            {t.lockOverlay.emergencyBtn}
          </button>
        </div>
      </div>
    </div>
  );
});
