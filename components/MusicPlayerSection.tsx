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

  const embedHeight = parsedEmbed?.platform === "spotify" ? (parsedEmbed.kind === "playlist" ? 152 : 80) : parsedEmbed?.platform === "applemusic" ? (parsedEmbed.kind === "playlist" ? 450 : 175) : 200;

  return (
    <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MusicNoteIcon className="h-4 w-4 text-accent" />
          <h2 className="text-base font-semibold tracking-[-0.02em] text-primary">{t.music.title}</h2>
        </div>

        <button
          type="button"
          aria-expanded={showAddForm}
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError("");
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-control-card bg-elevated px-3 text-xs font-medium text-primary transition-colors duration-100 hover:border-primary active:bg-chip"
        >
          <PlusIcon className="h-3.5 w-3.5 text-accent" />
          <span>{showAddForm ? t.music.cancelBtn : t.music.addBtn}</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleSaveCustomSource} className="rounded-lg border border-subtle bg-canvas p-3 space-y-3">
          <div>
            <label htmlFor={`${baseId}-title`} className="block text-xs font-medium text-secondary">
              {t.music.titleLabel}
            </label>
            <input
              id={`${baseId}-title`}
              type="text"
              maxLength={100}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={t.music.titlePlaceholder}
              className="mt-1 min-h-11 w-full rounded-md border border-control bg-card px-3 text-sm text-primary placeholder-secondary"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-url`} className="block text-xs font-medium text-secondary">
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
              className="mt-1 min-h-11 w-full rounded-md border border-control bg-card px-3 text-sm text-primary placeholder-secondary"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="min-h-11 rounded-md border border-control px-3 text-xs font-medium text-primary hover:bg-elevated active:bg-chip">
              {t.music.cancelBtn}
            </button>
            <button type="submit" className="min-h-11 rounded-md bg-brand px-4 text-xs font-medium text-on-brand hover:bg-brand-hover active:bg-brand-active">
              {t.music.saveBtn}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-lg border border-subtle bg-canvas p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-secondary">{t.music.timerLabel}</span>
          <span className="font-mono text-xs font-medium text-primary">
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
                  active ? "border border-accent bg-brand/25 text-primary" : "border border-control bg-card text-secondary hover:text-primary active:bg-chip"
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
              className="min-h-11 w-20 rounded-md border border-control bg-card px-2.5 font-mono text-xs text-primary placeholder-secondary"
            />
            <button type="submit" className="min-h-11 rounded-md border border-control bg-elevated px-3 text-xs font-medium text-primary hover:border-primary active:bg-chip">
              {t.music.setBtn}
            </button>
          </form>
        </div>

        {timerJustFinished && !isPlaying && (
          <p role="status" className="rounded-md border border-success bg-success/10 px-3 py-2 text-xs text-success">
            {t.music.timerEnded}
          </p>
        )}
      </div>

      <ul className="divide-y divide-subtle rounded-lg border border-subtle bg-canvas overflow-hidden">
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
                  selected ? "bg-brand/15 text-primary" : "text-secondary hover:bg-elevated hover:text-primary active:bg-chip"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-success bg-success text-inverse" : "border-control"}`}>
                    {selected && <CheckIcon className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate text-sm font-medium text-primary">{preset.title}</span>
                </span>
                <span className="shrink-0 rounded-sm bg-chip px-2 py-0.5 font-mono text-xs text-secondary">{platformText}</span>
              </button>

              {isCustom && (
                <button
                  type="button"
                  aria-label={`${t.music.deleteAria}: ${preset.title}`}
                  onClick={() => onDeletePreset(preset.id)}
                  className="flex min-h-11 min-w-11 items-center justify-center text-secondary hover:bg-danger/15 hover:text-danger"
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
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand transition-colors duration-100 hover:bg-brand-hover active:bg-brand-active"
            >
              <PlayIcon className="h-3.5 w-3.5" />
              <span>{format(t.music.playBtn, { mins: durationMinutes })}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStopPlayback}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-danger bg-danger/15 px-4 text-sm font-medium text-danger transition-colors duration-100 hover:bg-danger/25 active:bg-danger/30"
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
            <div className="overflow-hidden rounded-lg border border-subtle bg-canvas">
              {parsedEmbed.platform === "audio" ? (
                <div className="p-3">
                  <audio src={parsedEmbed.embedUrl} controls autoPlay loop className="h-10 w-full" />
                </div>
              ) : parsedEmbed.platform === "applemusic" ? (
                <iframe
                  key={`${activePreset.id}-${parsedEmbed.embedUrl}`}
                  src={parsedEmbed.embedUrl}
                  title={activePreset.title}
                  width={360}
                  height={embedHeight}
                  allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write *"
                  sandbox="allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="block w-full border-0"
                />
              ) : (
                <iframe
                  key={`${activePreset.id}-${parsedEmbed.embedUrl}`}
                  src={parsedEmbed.embedUrl}
                  title={activePreset.title}
                  width={360}
                  height={embedHeight}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="block w-full border-0"
                />
              )}
              <div className="flex items-center justify-between gap-2 border-t border-subtle bg-card px-3 py-1.5">
                <span className="truncate text-xs text-secondary">{activePreset.title}</span>
                <a
                  href={activePreset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center rounded-md px-2.5 text-xs font-medium text-accent transition-colors duration-100 hover:text-primary"
                >
                  {format(t.music.openExternalLink, {
                    platform: t.music.platforms[activePreset.platform],
                  })}
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
