"use client";

import React, { useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { getRequiredChallengeCount } from "@/lib/storage";
import type { BrainDumpCategory, BrainDumpItem, MusicPreset, SocialAppId } from "@/lib/types";
import { BrainDumpSection } from "./BrainDumpSection";
import { AlertTriangleIcon, LockIcon, SOCIAL_APP_NAMES, SocialAppGlyph } from "./icons";
import { MusicPlayerSection } from "./MusicPlayerSection";

interface LockScreenOverlayProps {
  clockHHMM: string;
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
  onCompleteDisciplinedNight: () => void;
}

export function LockScreenOverlay({
  clockHHMM,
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
  onCompleteDisciplinedNight,
}: LockScreenOverlayProps) {
  const { t, format } = useI18n();
  const [innerTab, setInnerTab] = useState<"music" | "notes" | "apps">("music");
  const requiredChallenges = getRequiredChallengeCount(bolosCount);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="sleep-lock-heading" className="fixed inset-0 z-40 overflow-y-auto bg-canvas text-primary">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-between px-4 py-6">
        <div className="space-y-4">
          <div className="rounded-xl border border-subtle bg-card p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-3xl font-semibold tracking-[-0.03em] text-primary">{clockHHMM}</p>
              <span className="font-mono text-xs text-secondary">
                {bedtimeStart} - {bedtimeEnd}
              </span>
            </div>

            <h1 id="sleep-lock-heading" className="text-lg font-semibold tracking-[-0.02em] text-primary">
              {t.lockOverlay.title}
            </h1>
            <p className="text-xs leading-relaxed text-secondary">{t.lockOverlay.guardNote}</p>

            {hadEscapeWarning && (
              <div role="alert" className="flex items-start gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2 text-xs text-warning">
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t.lockOverlay.escapeWarning}</span>
              </div>
            )}
          </div>

          <div role="tablist" className="grid grid-cols-3 gap-2 rounded-lg border border-subtle bg-card p-1.5">
            {(
              [
                { id: "music", label: t.lockOverlay.tabMusic },
                { id: "notes", label: t.lockOverlay.tabNotes },
                { id: "apps", label: t.lockOverlay.tabApps },
              ] as const
            ).map((tab) => {
              const active = innerTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setInnerTab(tab.id)}
                  className={`min-h-11 rounded-md text-xs font-medium transition-colors duration-100 ${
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {lockedApps.map((appId) => (
                  <button
                    key={appId}
                    type="button"
                    onClick={() => onRequestEmergencyUnlock(appId)}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-control-card bg-canvas px-3 py-2 text-left transition-colors duration-100 hover:border-danger active:bg-elevated"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-primary">
                      <SocialAppGlyph appId={appId} className="h-4 w-4 text-accent" />
                      <span>{SOCIAL_APP_NAMES[appId]}</span>
                    </span>
                    <LockIcon className="h-4 w-4 text-danger" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="mt-6 space-y-2.5 border-t border-subtle pt-4">
          <button
            type="button"
            onClick={onCompleteDisciplinedNight}
            className="min-h-11 w-full rounded-md border border-success bg-success/15 px-4 text-sm font-semibold text-success transition-colors duration-100 hover:bg-success/25"
          >
            {t.lockOverlay.wakeFinishBtn}
          </button>

          <button
            type="button"
            onClick={() => onRequestEmergencyUnlock(null)}
            className="min-h-11 w-full rounded-md border border-control-card bg-card px-4 text-xs font-medium text-primary transition-colors duration-100 hover:border-danger hover:text-danger"
          >
            {format(t.lockOverlay.emergencyBtn, {
              count: requiredChallenges,
            })}
          </button>
        </div>
      </div>
    </div>
  );
}
