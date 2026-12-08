"use client";

import React, { memo, useCallback, useId, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { MusicPreset } from "@/lib/types";
import { parseMusicUrl } from "@/lib/utils/music-player";
import { formatDurationSeconds } from "@/lib/utils/time-format";
import { SystemVectorIcon } from "./system-vector-icon";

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

const QUICK_TIMER_MINUTES = [15, 30, 45, 60] as const;

export const MusicPlayerSection = memo(function MusicPlayerSection({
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

  const activePreset = useMemo(() => presets.find((p) => p.id === selectedId) ?? presets[0] ?? null, [presets, selectedId]);
  const parsedEmbed = useMemo(() => (activePreset ? parseMusicUrl(activePreset.url) : null), [activePreset]);

  const embedHeight = useMemo(() => {
    if (parsedEmbed?.platform === "spotify") {
      return parsedEmbed.kind === "playlist" ? 352 : 152;
    }
    if (parsedEmbed?.platform === "applemusic") {
      return parsedEmbed.kind === "playlist" ? 450 : 175;
    }
    return 220;
  }, [parsedEmbed]);

  const timerStatusText = useMemo(
    () =>
      isPlaying
        ? format(t.music.stopsIn, {
            time: formatDurationSeconds(remainingSeconds),
          })
        : `${durationMinutes}m`,
    [durationMinutes, format, isPlaying, remainingSeconds, t],
  );

  const handleToggleAddForm = useCallback(() => {
    setShowAddForm((prev) => !prev);
    setFormError("");
  }, []);

  const handleCloseAddForm = useCallback(() => {
    setShowAddForm(false);
    setFormError("");
  }, []);

  const handleDurationPillClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const mins = Number(e.currentTarget.dataset.mins);

      if (!Number.isNaN(mins) && mins > 0) {
        setDurationMinutes(mins);
        onChangeTimerDuration(mins);
      }
    },
    [onChangeTimerDuration],
  );

  const handleCustomMinutesChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomMinutesStr(e.target.value);
  }, []);

  const handleApplyCustomMinutes = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const num = Number(customMinutesStr);

      if (!Number.isNaN(num) && num >= 1 && num <= 240) {
        const rounded = Math.round(num);
        setDurationMinutes(rounded);
        onChangeTimerDuration(rounded);
        setCustomMinutesStr("");
      }
    },
    [customMinutesStr, onChangeTimerDuration],
  );

  const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomTitle(e.target.value);
  }, []);

  const handleUrlChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomUrl(e.target.value);
  }, []);

  const handleSaveCustomSource = useCallback(
    (e: React.FormEvent) => {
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
    },
    [customTitle, customUrl, durationMinutes, onAddPreset, onSelectPreset, t],
  );

  const handlePresetSelectClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const presetId = e.currentTarget.dataset.presetId;
      if (presetId) onSelectPreset(presetId);
    },
    [onSelectPreset],
  );

  const handlePresetDeleteClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const presetId = e.currentTarget.dataset.presetId;
      if (presetId) onDeletePreset(presetId);
    },
    [onDeletePreset],
  );

  const handleStartClick = useCallback(() => {
    onStartPlayback(durationMinutes);
  }, [durationMinutes, onStartPlayback]);

  return (
    <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SystemVectorIcon name="music-note" className="h-4 w-4 text-accent" />
          <h2 className="text-base font-semibold tracking-[-0.02em] text-primary">{t.music.title}</h2>
        </div>

        <button
          type="button"
          aria-expanded={showAddForm}
          onClick={handleToggleAddForm}
          className="inline-flex h-8.5 items-center gap-1.5 rounded-md border border-control-card bg-elevated px-2.5 text-xs font-medium text-primary transition-colors duration-100 hover:border-primary active:bg-chip"
        >
          <SystemVectorIcon name="plus" className="h-3.5 w-3.5 text-accent" />
          <span>{showAddForm ? t.music.cancelBtn : t.music.addBtn}</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleSaveCustomSource} className="rounded-lg border border-subtle bg-canvas p-3 space-y-2.5">
          <div>
            <label htmlFor={`${baseId}-title`} className="block text-xs font-medium text-secondary">
              {t.music.titleLabel}
            </label>
            <input
              id={`${baseId}-title`}
              type="text"
              maxLength={100}
              value={customTitle}
              onChange={handleTitleChange}
              placeholder={t.music.titlePlaceholder}
              className="mt-1 h-9 w-full rounded-md border border-control bg-card px-2.5 py-1 text-sm text-primary placeholder-secondary"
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
              onChange={handleUrlChange}
              placeholder={t.music.urlPlaceholder}
              className="mt-1 h-9 w-full rounded-md border border-control bg-card px-2.5 py-1 text-sm text-primary placeholder-secondary"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={handleCloseAddForm} className="h-9 rounded-md border border-control px-3 text-xs font-medium text-primary hover:bg-elevated active:bg-chip">
              {t.music.cancelBtn}
            </button>
            <button type="submit" className="h-9 rounded-md bg-brand px-3.5 text-xs font-medium text-on-brand hover:bg-brand-hover active:bg-brand-active">
              {t.music.saveBtn}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-lg border border-subtle bg-canvas p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-secondary">{t.music.timerLabel}</span>
          <span className="font-mono text-xs font-medium tabular-nums text-primary">{timerStatusText}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_TIMER_MINUTES.map((mins) => {
            const active = durationMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                data-mins={mins}
                aria-pressed={active}
                onClick={handleDurationPillClick}
                className={`h-8.5 min-w-11 rounded-md px-2.5 font-mono text-xs font-medium transition-colors duration-100 ${
                  active ? "border border-accent bg-brand/25 text-primary" : "border border-control bg-card text-secondary hover:text-primary active:bg-chip"
                }`}
              >
                {mins}m
              </button>
            );
          })}

          <form onSubmit={handleApplyCustomMinutes} className="flex items-center gap-1.5">
            <label htmlFor={`${baseId}-mins`} className="sr-only">
              {t.music.customMinLabel}
            </label>
            <input
              id={`${baseId}-mins`}
              type="number"
              min={1}
              max={240}
              value={customMinutesStr}
              onChange={handleCustomMinutesChange}
              placeholder={t.music.customMinLabel}
              className="h-8.5 w-18 rounded-md border border-control bg-card px-2 py-1 font-mono text-xs text-primary placeholder-secondary"
            />
            <button type="submit" className="h-8.5 rounded-md border border-control bg-elevated px-2.5 text-xs font-medium text-primary hover:border-primary active:bg-chip">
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

      <ul className="divide-y divide-subtle overflow-hidden rounded-lg border border-subtle bg-canvas">
        {presets.map((preset) => {
          const selected = preset.id === activePreset?.id;
          const isCustom = preset.id.startsWith("custom-");
          const platformText = t.music.platforms[preset.platform];
          const kindText = preset.platform === "builtin" ? null : preset.kind === "playlist" ? t.music.kindPlaylist : t.music.kindTrack;

          return (
            <li key={preset.id} className="flex items-center">
              <button
                type="button"
                data-preset-id={preset.id}
                aria-pressed={selected}
                onClick={handlePresetSelectClick}
                className={`flex min-h-10 flex-1 items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-100 ${
                  selected ? "bg-brand/15 text-primary" : "text-secondary hover:bg-elevated hover:text-primary active:bg-chip"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-success bg-success text-inverse" : "border-control"}`}>
                    {selected && <SystemVectorIcon name="check" className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate text-sm font-medium text-primary">{preset.title}</span>
                </span>
                <span className="shrink-0 rounded-sm bg-chip px-2 py-0.5 font-mono text-xs text-secondary">{kindText ? `${platformText} / ${kindText}` : platformText}</span>
              </button>

              {isCustom && (
                <button
                  type="button"
                  data-preset-id={preset.id}
                  aria-label={`${t.music.deleteAria}: ${preset.title}`}
                  onClick={handlePresetDeleteClick}
                  className="flex min-h-10 min-w-10 items-center justify-center text-secondary hover:bg-danger/15 hover:text-danger"
                >
                  <SystemVectorIcon name="trash" className="h-4 w-4" />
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
              onClick={handleStartClick}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand transition-colors duration-100 hover:bg-brand-hover active:bg-brand-active"
            >
              <SystemVectorIcon name="play" className="h-3.5 w-3.5" />
              <span>{format(t.music.playBtn, { mins: durationMinutes })}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStopPlayback}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-danger bg-danger/15 px-4 text-sm font-medium text-danger transition-colors duration-100 hover:bg-danger/25 active:bg-danger/30"
            >
              <SystemVectorIcon name="stop" className="h-3.5 w-3.5" />
              <span>
                {format(t.music.stopBtn, {
                  time: formatDurationSeconds(remainingSeconds),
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
                  className="inline-flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-accent transition-colors duration-100 hover:text-primary"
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
});
