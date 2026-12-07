"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import { buildLast7DaysSlots, getRequiredChallengeCount } from "@/lib/storage";
import type { BrainDumpItem, DailySleepRecord, SessionLogEntry, SessionLogKind } from "@/lib/types";
import { CheckIcon } from "./icons";

interface StatsViewProps {
  currentStreak: number;
  bestStreak: number;
  bolosCount: number;
  totalSavedMinutes: number;
  dailyRecords: DailySleepRecord[];
  brainDumpItems: BrainDumpItem[];
  sessionLogs: SessionLogEntry[];
  referenceTimestamp: number;
}

const LOG_CHIP_STYLES: Record<SessionLogKind, string> = {
  sleep_on_time: "border border-[#3DD68C]/50 bg-[#3DD68C]/15 text-[#3DD68C]",
  challenge_aborted_saved: "border border-[#8A94F0]/50 bg-[#5E6AD2]/20 text-[#8A94F0]",
  emergency_unlock: "border border-[#F0C000]/50 bg-[#F0C000]/15 text-[#F0C000]",
  escape_violation: "border border-[#FF6E6E]/50 bg-[#FF6E6E]/15 text-[#FF6E6E]",
  music_completed: "border border-[#6A6E7F] bg-[#252536] text-[#F1F1F4]",
};

export function StatsView({ currentStreak, bestStreak, bolosCount, totalSavedMinutes, dailyRecords, brainDumpItems, sessionLogs, referenceTimestamp }: StatsViewProps) {
  const { locale, t, format } = useI18n();

  const savedHours = Math.floor(totalSavedMinutes / 60);
  const savedRemMins = totalSavedMinutes % 60;
  const activeGate = getRequiredChallengeCount(bolosCount);
  const doneNotes = brainDumpItems.filter((b) => b.done).length;
  const daySlots = buildLast7DaysSlots(dailyRecords, referenceTimestamp, locale);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-[-0.03em] text-[#F1F1F4]">{t.stats.pageTitle}</h1>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#2C2C3A] pb-3">
          <div>
            <p className="text-xs font-medium text-[#9CA1AB]">{t.stats.streakLabel}</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-[#3DD68C]">
              {currentStreak} <span className="text-sm font-normal text-[#9CA1AB]">{t.stats.daysUnit}</span>
            </p>
          </div>
          <p className="font-mono text-xs text-[#9CA1AB]">{format(t.stats.bestLabel, { count: bestStreak })}</p>
        </div>

        <dl className="mt-3 grid grid-cols-3 gap-2 text-left">
          <div>
            <dt className="text-xs text-[#9CA1AB]">{t.stats.savedLabel}</dt>
            <dd className="mt-0.5 font-mono text-base font-semibold text-[#F1F1F4]">
              {savedHours}
              {t.stats.hoursUnit} {savedRemMins}
              {t.stats.minsUnit}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#9CA1AB]">{t.stats.gateLabel}</dt>
            <dd className="mt-0.5 font-mono text-base font-semibold text-[#8A94F0]">
              {activeGate} ({bolosCount}x)
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#9CA1AB]">{t.stats.notesDoneLabel}</dt>
            <dd className="mt-0.5 font-mono text-base font-semibold text-[#F1F1F4]">
              {doneNotes}/{brainDumpItems.length}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#F1F1F4]">{t.stats.weeklyTitle}</h2>
          <div className="flex items-center gap-3 text-xs text-[#9CA1AB]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#3DD68C]" />
              {t.stats.onTimeLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FF6E6E]" />
              {t.stats.violationLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {daySlots.map((slot) => {
            const rec = slot.record;
            const statusText = !rec ? t.stats.noRecordLabel : rec.onTime ? t.stats.onTimeLabel : t.stats.violationLabel;

            return (
              <div key={slot.dateKey} title={`${slot.dateKey}: ${statusText}`} className="flex flex-col items-center gap-1.5 rounded-md border border-[#2C2C3A] bg-[#101014] py-2.5 px-1">
                <span className="font-mono text-xs text-[#9CA1AB]">{slot.weekdayShort}</span>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border font-mono text-xs font-semibold ${
                    !rec ? "border-[#626675] text-[#9CA1AB]" : rec.onTime ? "border-[#3DD68C] bg-[#3DD68C]/20 text-[#3DD68C]" : "border-[#FF6E6E] bg-[#FF6E6E]/20 text-[#FF6E6E]"
                  }`}
                >
                  {!rec ? "-" : rec.onTime ? <CheckIcon className="h-3 w-3" /> : "!"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-2.5">
        <h2 className="text-base font-semibold text-[#F1F1F4]">{t.stats.historyTitle}</h2>

        <div className="rounded-lg border border-[#2C2C3A] bg-[#101014] overflow-hidden">
          {sessionLogs.length === 0 ? (
            <p className="p-4 text-xs leading-relaxed text-[#9CA1AB]">{t.stats.historyEmpty}</p>
          ) : (
            <ul className="divide-y divide-[#2C2C3A]">
              {sessionLogs.slice(0, 10).map((log) => (
                <li key={log.id} className="px-3 py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#9CA1AB]">{log.code}</span>
                      <span className={`rounded-sm px-2 py-0.5 text-xs font-medium ${LOG_CHIP_STYLES[log.kind]}`}>{t.stats.logKinds[log.kind]}</span>
                    </div>
                    <span className="font-mono text-xs text-[#9CA1AB]">{log.timestamp}</span>
                  </div>
                  <p className="text-xs text-[#F1F1F4]">{log.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
