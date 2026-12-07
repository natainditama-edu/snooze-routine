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
    <div role="dialog" aria-modal="true" aria-labelledby="sleep-lock-heading" className="fixed inset-0 z-40 overflow-y-auto bg-[#101014] text-[#F1F1F4]">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-between px-4 py-6">
        <div className="space-y-4">
          <div className="rounded-xl border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-3xl font-semibold tracking-[-0.03em] text-[#F1F1F4]">{clockHHMM}</p>
              <span className="font-mono text-xs text-[#9CA1AB]">
                {bedtimeStart} - {bedtimeEnd}
              </span>
            </div>

            <h1 id="sleep-lock-heading" className="text-lg font-semibold tracking-[-0.02em] text-[#F1F1F4]">
              {t.lockOverlay.title}
            </h1>
            <p className="text-xs leading-relaxed text-[#9CA1AB]">{t.lockOverlay.guardNote}</p>

            {hadEscapeWarning && (
              <div role="alert" className="flex items-start gap-2 rounded-md border border-[#F0C000] bg-[#F0C000]/10 px-3 py-2 text-xs text-[#F0C000]">
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t.lockOverlay.escapeWarning}</span>
              </div>
            )}
          </div>

          <div role="tablist" className="grid grid-cols-3 gap-2 rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-1.5">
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
                    active ? "border border-[#8A94F0] bg-[#5E6AD2]/20 text-[#F1F1F4]" : "border border-transparent text-[#9CA1AB] hover:text-[#F1F1F4]"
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
            <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
              <h2 className="text-base font-semibold text-[#F1F1F4]">{t.sleepView.appsTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {lockedApps.map((appId) => (
                  <button
                    key={appId}
                    type="button"
                    onClick={() => onRequestEmergencyUnlock(appId)}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-[#6A6E7F] bg-[#101014] px-3 py-2 text-left transition-colors duration-100 hover:border-[#FF6E6E] active:bg-[#1F1F2E]"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium text-[#F1F1F4]">
                      <SocialAppGlyph appId={appId} className="h-4 w-4 text-[#8A94F0]" />
                      <span>{SOCIAL_APP_NAMES[appId]}</span>
                    </span>
                    <LockIcon className="h-4 w-4 text-[#FF6E6E]" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="mt-6 space-y-2.5 border-t border-[#2C2C3A] pt-4">
          <button
            type="button"
            onClick={onCompleteDisciplinedNight}
            className="min-h-11 w-full rounded-md border border-[#3DD68C] bg-[#3DD68C]/15 px-4 text-sm font-semibold text-[#3DD68C] transition-colors duration-100 hover:bg-[#3DD68C]/25"
          >
            {t.lockOverlay.wakeFinishBtn}
          </button>

          <button
            type="button"
            onClick={() => onRequestEmergencyUnlock(null)}
            className="min-h-11 w-full rounded-md border border-[#6A6E7F] bg-[#1B1B25] px-4 text-xs font-medium text-[#F1F1F4] transition-colors duration-100 hover:border-[#FF6E6E] hover:text-[#FF6E6E]"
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
