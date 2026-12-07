"use client";

import React, { useId, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { parseMusicUrl } from "@/lib/music-parser";
import type { MusicPreset } from "@/lib/types";
import { CheckIcon, MusicNoteIcon, PlayIcon, PlusIcon, StopIcon, TrashIcon } from "./icons";

interface MusicPlayerSectionProps {
  presets: MusicPreset[];
  selectedId: string;
  isPlaying: boolean;
  remainingSeconds: number;
  totalTimerSeconds: number;
  timerJustFinished: boolean;
  onSelectPreset: (id: string) => void;
  onStartPlayback: (durationMinutes: number) => void;
  onStopPlayback: () => void;
  onChangeTimerDuration: (minutes: number) => void;
  onAddPreset: (preset: MusicPreset) => void;
  onDeletePreset: (id: string) => void;
}

const QUICK_TIMER_MINUTES = [15, 30, 45, 60];

function formatMMSS(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function MusicPlayerSection({
  presets,
  selectedId,
  isPlaying,
  remainingSeconds,
  totalTimerSeconds,
  timerJustFinished,
  onSelectPreset,
  onStartPlayback,
  onStopPlayback,
  onChangeTimerDuration,
  onAddPreset,
  onDeletePreset,
}: MusicPlayerSectionProps) {
  const { t, format } = useI18n();
  const baseId = useId();
  const [durationMinutes, setDurationMinutes] = useState<number>(totalTimerSeconds > 0 ? Math.round(totalTimerSeconds / 60) : 30);
  const [customMinutesStr, setCustomMinutesStr] = useState<string>("");
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [customTitle, setCustomTitle] = useState<string>("");
  const [customUrl, setCustomUrl] = useState<string>("");
  const [formError, setFormError] = useState<string>("");

  const activePreset = presets.find((p) => p.id === selectedId) ?? presets[0] ?? null;
  const parsedEmbed = activePreset ? parseMusicUrl(activePreset.url) : null;

  const handleDurationPill = (mins: number) => {
    setDurationMinutes(mins);
    onChangeTimerDuration(mins);
  };

  const handleApplyCustomMinutes = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(customMinutesStr);
    if (!Number.isNaN(num) && num >= 1 && num <= 240) {
      const rounded = Math.round(num);
      setDurationMinutes(rounded);
      onChangeTimerDuration(rounded);
      setCustomMinutesStr("");
    }
  };

  const handleSaveCustomSource = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const parsed = parseMusicUrl(customUrl);
    if (!parsed) {
      setFormError(t.music.invalidUrl);
      return;
    }

    const platformLabel = t.music.platforms[parsed.platform];
    const kindLabel = parsed.kind === "playlist" ? t.music.kindPlaylist : t.music.kindTrack;
    const cleanTitle = customTitle.trim() || `${platformLabel} (${kindLabel})`;

    const newPreset: MusicPreset = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      platform: parsed.platform,
      kind: parsed.kind,
      url: parsed.cleanUrl,
      defaultDurationMinutes: durationMinutes,
    };

    onAddPreset(newPreset);
    onSelectPreset(newPreset.id);
    setCustomTitle("");
    setCustomUrl("");
    setShowAddForm(false);
  };

  const embedHeight = parsedEmbed?.platform === "spotify" ? (parsedEmbed.kind === "playlist" ? 152 : 80) : parsedEmbed?.platform === "applemusic" ? 175 : 180;

  return (
    <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MusicNoteIcon className="h-4 w-4 text-[#8A94F0]" />
          <h2 className="text-base font-semibold tracking-[-0.02em] text-[#F1F1F4]">{t.music.title}</h2>
        </div>

        <button
          type="button"
          aria-expanded={showAddForm}
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError("");
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[#6A6E7F] bg-[#1F1F2E] px-3 text-xs font-medium text-[#F1F1F4] transition-colors duration-100 hover:border-[#F1F1F4] active:bg-[#252536]"
        >
          <PlusIcon className="h-3.5 w-3.5 text-[#8A94F0]" />
          <span>{showAddForm ? t.music.cancelBtn : t.music.addBtn}</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleSaveCustomSource} className="rounded-lg border border-[#2C2C3A] bg-[#101014] p-3 space-y-3">
          <div>
            <label htmlFor={`${baseId}-title`} className="block text-xs font-medium text-[#9CA1AB]">
              {t.music.titleLabel}
            </label>
            <input
              id={`${baseId}-title`}
              type="text"
              maxLength={100}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={t.music.titlePlaceholder}
              className="mt-1 min-h-11 w-full rounded-md border border-[#626675] bg-[#1B1B25] px-3 text-sm text-[#F1F1F4] placeholder-[#9CA1AB]"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-url`} className="block text-xs font-medium text-[#9CA1AB]">
              {t.music.urlLabel}
            </label>
            <input
              id={`${baseId}-url`}
              type="url"
              required
              maxLength={500}
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder={t.music.urlPlaceholder}
              className="mt-1 min-h-11 w-full rounded-md border border-[#626675] bg-[#1B1B25] px-3 text-sm text-[#F1F1F4] placeholder-[#9CA1AB]"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-[#FF6E6E]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-11 rounded-md border border-[#626675] px-3 text-xs font-medium text-[#F1F1F4] hover:bg-[#1F1F2E] active:bg-[#252536]"
            >
              {t.music.cancelBtn}
            </button>
            <button type="submit" className="min-h-11 rounded-md bg-[#5E6AD2] px-4 text-xs font-medium text-white hover:bg-[#4E5BBF] active:bg-[#4550AD]">
              {t.music.saveBtn}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-lg border border-[#2C2C3A] bg-[#101014] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#9CA1AB]">{t.music.timerLabel}</span>
          <span className="font-mono text-xs font-medium text-[#F1F1F4]">
            {isPlaying
              ? format(t.music.stopsIn, {
                  time: formatMMSS(remainingSeconds),
                })
              : `${durationMinutes}m`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK_TIMER_MINUTES.map((mins) => {
            const active = durationMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                aria-pressed={active}
                onClick={() => handleDurationPill(mins)}
                className={`min-h-11 min-w-11 rounded-md px-3 font-mono text-xs font-medium transition-colors duration-100 ${
                  active ? "border border-[#8A94F0] bg-[#5E6AD2]/25 text-[#F1F1F4]" : "border border-[#626675] bg-[#1B1B25] text-[#9CA1AB] hover:text-[#F1F1F4] active:bg-[#252536]"
                }`}
              >
                {mins}m
              </button>
            );
          })}

          <form onSubmit={handleApplyCustomMinutes} className="flex items-center gap-2">
            <label htmlFor={`${baseId}-mins`} className="sr-only">
              {t.music.customMinLabel}
            </label>
            <input
              id={`${baseId}-mins`}
              type="number"
              min={1}
              max={240}
              value={customMinutesStr}
              onChange={(e) => setCustomMinutesStr(e.target.value)}
              placeholder={t.music.customMinLabel}
              className="min-h-11 w-20 rounded-md border border-[#626675] bg-[#1B1B25] px-2.5 font-mono text-xs text-[#F1F1F4] placeholder-[#9CA1AB]"
            />
            <button type="submit" className="min-h-11 rounded-md border border-[#626675] bg-[#1F1F2E] px-3 text-xs font-medium text-[#F1F1F4] hover:border-[#F1F1F4] active:bg-[#252536]">
              {t.music.setBtn}
            </button>
          </form>
        </div>

        {timerJustFinished && !isPlaying && (
          <p role="status" className="rounded-md border border-[#3DD68C] bg-[#3DD68C]/10 px-3 py-2 text-xs text-[#3DD68C]">
            {t.music.timerEnded}
          </p>
        )}
      </div>

      <ul className="divide-y divide-[#2C2C3A] rounded-lg border border-[#2C2C3A] bg-[#101014] overflow-hidden">
        {presets.map((preset) => {
          const selected = preset.id === activePreset?.id;
          const isCustom = preset.id.startsWith("custom-");
          const platformText = t.music.platforms[preset.platform];

          return (
            <li key={preset.id} className="flex items-center">
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectPreset(preset.id)}
                className={`flex min-h-11 flex-1 items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-100 ${
                  selected ? "bg-[#5E6AD2]/15 text-[#F1F1F4]" : "text-[#9CA1AB] hover:bg-[#1F1F2E] hover:text-[#F1F1F4] active:bg-[#252536]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-[#3DD68C] bg-[#3DD68C] text-[#101014]" : "border-[#626675]"}`}>
                    {selected && <CheckIcon className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate text-sm font-medium text-[#F1F1F4]">{preset.title}</span>
                </span>
                <span className="shrink-0 rounded-sm bg-[#252536] px-2 py-0.5 font-mono text-xs text-[#9CA1AB]">{platformText}</span>
              </button>

              {isCustom && (
                <button
                  type="button"
                  aria-label={`${t.music.deleteAria}: ${preset.title}`}
                  onClick={() => onDeletePreset(preset.id)}
                  className="flex min-h-11 min-w-11 items-center justify-center text-[#9CA1AB] hover:bg-[#FF6E6E]/15 hover:text-[#FF6E6E]"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {activePreset && (
        <div className="space-y-3">
          {!isPlaying ? (
            <button
              type="button"
              onClick={() => onStartPlayback(durationMinutes)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white transition-colors duration-100 hover:bg-[#4E5BBF] active:bg-[#4550AD]"
            >
              <PlayIcon className="h-3.5 w-3.5" />
              <span>{format(t.music.playBtn, { mins: durationMinutes })}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStopPlayback}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#FF6E6E] bg-[#FF6E6E]/15 px-4 text-sm font-medium text-[#FF6E6E] transition-colors duration-100 hover:bg-[#FF6E6E]/25 active:bg-[#FF6E6E]/30"
            >
              <StopIcon className="h-3.5 w-3.5" />
              <span>
                {format(t.music.stopBtn, {
                  time: formatMMSS(remainingSeconds),
                })}
              </span>
            </button>
          )}

          {isPlaying && parsedEmbed && parsedEmbed.platform !== "builtin" && (
            <div className="overflow-hidden rounded-lg border border-[#2C2C3A] bg-[#101014]">
              {parsedEmbed.platform === "audio" ? (
                <div className="p-3">
                  <audio src={parsedEmbed.embedUrl} controls autoPlay loop className="h-10 w-full" />
                </div>
              ) : (
                <iframe
                  key={`${activePreset.id}-${parsedEmbed.embedUrl}`}
                  src={parsedEmbed.embedUrl}
                  title={activePreset.title}
                  width={360}
                  height={embedHeight}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="block w-full border-0"
                />
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
