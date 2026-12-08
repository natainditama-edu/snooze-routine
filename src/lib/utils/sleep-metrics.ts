import type { ChallengeDefinition, DailySleepRecord, Locale } from "../types";
import { CHALLENGE_CATALOG } from "./challenge-catalog";
import { formatLocalDateKey } from "./time-format";

export interface DaySlotSummary {
  dateKey: string;
  weekdayShort: string;
  record: DailySleepRecord | null;
}

export function getRequiredChallengeCount(bolosCount: number): 2 | 3 | 4 | 5 {
  if (bolosCount <= 0) return 2;
  if (bolosCount === 1) return 3;
  if (bolosCount === 2) return 4;
  return 5;
}

export function getActiveChallengeSequence(bolosCount: number): ChallengeDefinition[] {
  const count = getRequiredChallengeCount(bolosCount);
  const extraSeconds = Math.min(bolosCount * 5, 15);

  const pool: ChallengeDefinition[] = CHALLENGE_CATALOG.map((spec) => ({
    id: spec.id,
    code: spec.code,
    mode: spec.mode,
    durationSeconds: spec.baseDurationSeconds > 0 ? spec.baseDurationSeconds + extraSeconds : 0,
  }));

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  return pool.slice(0, count);
}

export function upsertDailyRecord(records: DailySleepRecord[], dateKey: string, update: { onTime: boolean; bolosDelta: number; savedDelta: number }): DailySleepRecord[] {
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

export function buildWeeklySlots(records: DailySleepRecord[], referenceTimestamp: number, locale: Locale): DaySlotSummary[] {
  const baseDate = referenceTimestamp > 0 ? new Date(referenceTimestamp) : new Date(2026, 11, 7);
  const recordMap = new Map(records.map((r) => [r.date, r]));
  const intlLocale = locale === "zh" ? "zh-CN" : locale === "ja" ? "ja-JP" : locale === "es" ? "es-ES" : locale === "en" ? "en-US" : "id-ID";
  const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: "short" });

  const slots: DaySlotSummary[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - offset);
    const key = formatLocalDateKey(d);
    slots.push({
      dateKey: key,
      weekdayShort: fmt.format(d),
      record: recordMap.get(key) ?? null,
    });
  }
  return slots;
}
