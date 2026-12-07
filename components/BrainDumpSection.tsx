"use client";

import React, { useId, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { BrainDumpCategory, BrainDumpItem } from "@/lib/types";
import { CheckIcon, PlusIcon, TrashIcon } from "./icons";

interface BrainDumpSectionProps {
  items: BrainDumpItem[];
  onAddItem: (text: string, category: BrainDumpCategory) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onClearCompleted: () => void;
}

const CATEGORIES: BrainDumpCategory[] = ["work", "campus", "tomorrow", "personal"];

export function BrainDumpSection({ items, onAddItem, onToggleItem, onDeleteItem, onClearCompleted }: BrainDumpSectionProps) {
  const { t } = useI18n();
  const baseId = useId();
  const [text, setText] = useState<string>("");
  const [category, setCategory] = useState<BrainDumpCategory>("work");

  const doneCount = items.filter((i) => i.done).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onAddItem(cleaned, category);
    setText("");
  };

  return (
    <section className="rounded-lg border border-[#2C2C3A] bg-[#1B1B25] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#F1F1F4]">{t.brainDump.title}</h2>
        {doneCount > 0 && (
          <button type="button" onClick={onClearCompleted} className="min-h-11 rounded-md px-2.5 text-xs font-medium text-[#9CA1AB] hover:bg-[#1F1F2E] hover:text-[#F1F1F4]">
            {t.brainDump.clearDoneBtn}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div>
          <label htmlFor={`${baseId}-note`} className="block text-xs font-medium text-[#9CA1AB]">
            {t.brainDump.inputLabel}
          </label>
          <input
            id={`${baseId}-note`}
            type="text"
            maxLength={240}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.brainDump.inputPlaceholder}
            className="mt-1 min-h-11 w-full rounded-md border border-[#626675] bg-[#101014] px-3 text-sm text-[#F1F1F4] placeholder-[#9CA1AB]"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor={`${baseId}-cat`} className="block text-xs font-medium text-[#9CA1AB]">
              {t.brainDump.categoryLabel}
            </label>
            <select
              id={`${baseId}-cat`}
              value={category}
              onChange={(e) => setCategory(e.target.value as BrainDumpCategory)}
              className="mt-1 h-11 w-full rounded-md border border-[#626675] bg-[#101014] px-3 py-2 text-sm text-[#F1F1F4]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t.brainDump.categories[cat]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white transition-colors duration-100 hover:bg-[#4E5BBF] active:bg-[#4550AD]"
          >
            <PlusIcon className="h-4 w-4" />
            <span>{t.brainDump.addBtn}</span>
          </button>
        </div>
      </form>

      <div className="rounded-lg border border-[#2C2C3A] bg-[#101014] overflow-hidden">
        {items.length === 0 ? (
          <p className="px-3 py-4 text-xs leading-relaxed text-[#9CA1AB]">{t.brainDump.emptyState}</p>
        ) : (
          <ul className="divide-y divide-[#2C2C3A]">
            {items.map((item) => (
              <li key={item.id} className="flex min-h-11 items-center gap-1 pr-1 transition-colors duration-100 hover:bg-[#1F1F2E]">
                <button
                  type="button"
                  aria-label={`${t.brainDump.toggleAria}: ${item.text}`}
                  aria-pressed={item.done}
                  onClick={() => onToggleItem(item.id)}
                  className="flex min-h-11 min-w-11 shrink-0 items-center justify-center"
                >
                  <span
                    className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${item.done ? "border-[#3DD68C] bg-[#3DD68C] text-[#101014]" : "border-[#626675] bg-transparent"}`}
                  >
                    {item.done && <CheckIcon className="h-3 w-3" />}
                  </span>
                </button>

                <span className="shrink-0 font-mono text-xs text-[#9CA1AB]">{item.code}</span>
                <span className={`min-w-0 flex-1 px-2 py-2 text-sm leading-snug ${item.done ? "text-[#9CA1AB] line-through" : "font-medium text-[#F1F1F4]"}`}>{item.text}</span>
                <span className="shrink-0 rounded-sm bg-[#252536] px-2 py-0.5 text-xs text-[#9CA1AB]">{t.brainDump.categories[item.category]}</span>

                <button
                  type="button"
                  aria-label={`${t.brainDump.deleteAria}: ${item.text}`}
                  onClick={() => onDeleteItem(item.id)}
                  className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-[#9CA1AB] hover:bg-[#FF6E6E]/15 hover:text-[#FF6E6E]"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
