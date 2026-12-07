import type { ChallengeDefinition, DailySleepRecord, Locale } from "../types";
import { formatLocalDateKey } from "./time-format";

export interface DaySlotSummary {
  dateKey: string;
  weekdayShort: string;
  record: DailySleepRecord | null;
}

export function getRequiredChallengeCount(bolosCount: number): 3 | 4 | 5 {
  if (bolosCount <= 0) return 3;
  if (bolosCount === 1) return 4;
  return 5;
}

export function getActiveChallengeSequence(bolosCount: number): ChallengeDefinition[] {
  const count = getRequiredChallengeCount(bolosCount);
  const extraSeconds = Math.min(bolosCount * 10, 30);

  const all: ChallengeDefinition[] = [
    { id: "typing_oath", code: "CH-01", durationSeconds: 0 },
    { id: "camera_pose", code: "CH-02", durationSeconds: 30 + extraSeconds },
    { id: "mic_humming", code: "CH-03", durationSeconds: 30 + extraSeconds },
    { id: "orbit_object", code: "CH-04", durationSeconds: 25 + extraSeconds },
    { id: "camera_sway", code: "CH-05", durationSeconds: 35 + extraSeconds },
  ];

  return all.slice(0, count);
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
