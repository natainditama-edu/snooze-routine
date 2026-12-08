"use client";

import React, { memo, useCallback, useId, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { BrainDumpCategory, BrainDumpItem } from "@/lib/types";
import { SystemVectorIcon } from "./system-vector-icon";

interface BrainDumpSectionProps {
  items: BrainDumpItem[];
  onAddItem: (text: string, category: BrainDumpCategory) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onClearCompleted: () => void;
}

const CATEGORIES: readonly BrainDumpCategory[] = ["work", "campus", "tomorrow", "personal"];

export const BrainDumpSection = memo(function BrainDumpSection({ items, onAddItem, onToggleItem, onDeleteItem, onClearCompleted }: BrainDumpSectionProps) {
  const { t } = useI18n();
  const baseId = useId();

  const [text, setText] = useState<string>("");
  const [category, setCategory] = useState<BrainDumpCategory>("work");
  const doneCount = useMemo(() => items.filter((item) => item.done).length, [items]);

  const categoryOptions = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        code: cat,
        label: t.brainDump.categories[cat],
      })),
    [t],
  );

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
  }, []);

  const handleCategoryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategory(e.target.value as BrainDumpCategory);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const cleaned = text.trim();
      if (!cleaned) return;

      onAddItem(cleaned, category);
      setText("");
    },
    [category, onAddItem, text],
  );

  const handleToggleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const id = e.currentTarget.dataset.itemId;
      if (id) onToggleItem(id);
    },
    [onToggleItem],
  );

  const handleDeleteClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const id = e.currentTarget.dataset.itemId;
      if (id) onDeleteItem(id);
    },
    [onDeleteItem],
  );

  return (
    <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-[-0.02em] text-primary">{t.brainDump.title}</h2>
        {doneCount > 0 && (
          <button type="button" onClick={onClearCompleted} className="h-8 rounded-md px-2.5 text-xs font-medium text-secondary hover:bg-elevated hover:text-primary">
            {t.brainDump.clearDoneBtn}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div>
          <label htmlFor={`${baseId}-note`} className="block text-xs font-medium text-secondary">
            {t.brainDump.inputLabel}
          </label>
          <input
            id={`${baseId}-note`}
            type="text"
            maxLength={240}
            value={text}
            onChange={handleTextChange}
            placeholder={t.brainDump.inputPlaceholder}
            className="mt-1 h-9 w-full rounded-md border border-control bg-canvas px-2.5 py-1 text-sm text-primary placeholder-secondary"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor={`${baseId}-cat`} className="block text-xs font-medium text-secondary">
              {t.brainDump.categoryLabel}
            </label>
            <div className="relative mt-1">
              <select
                id={`${baseId}-cat`}
                value={category}
                onChange={handleCategoryChange}
                className="h-9 w-full appearance-none rounded-md border border-control bg-canvas pl-2.5 pr-8 py-1 text-sm text-primary"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <SystemVectorIcon name="chevron-down" className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-secondary" />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3.5 text-sm font-medium text-on-brand transition-colors duration-100 hover:bg-brand-hover active:bg-brand-active"
          >
            <SystemVectorIcon name="plus" className="h-3.5 w-3.5" />
            <span>{t.brainDump.addBtn}</span>
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border border-subtle bg-canvas">
        {items.length === 0 ? (
          <p className="px-3 py-4 text-xs leading-relaxed text-secondary">{t.brainDump.emptyState}</p>
        ) : (
          <ul className="divide-y divide-subtle">
            {items.map((item) => (
              <li key={item.id} className="flex min-h-11 items-center gap-1 pr-1 transition-colors duration-100 hover:bg-elevated">
                <button
                  type="button"
                  data-item-id={item.id}
                  aria-label={`${t.brainDump.toggleAria}: ${item.text}`}
                  aria-pressed={item.done}
                  onClick={handleToggleClick}
                  className="flex min-h-11 min-w-11 shrink-0 items-center justify-center"
                >
                  <span className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${item.done ? "border-success bg-success text-inverse" : "border-control bg-transparent"}`}>
                    {item.done && <SystemVectorIcon name="check" className="h-3 w-3" />}
                  </span>
                </button>

                <span className="shrink-0 font-mono text-xs text-secondary">{item.code}</span>
                <span className={`min-w-0 flex-1 px-2 py-2 text-sm leading-snug ${item.done ? "text-secondary line-through" : "font-medium text-primary"}`}>{item.text}</span>
                <span className="shrink-0 rounded-sm bg-chip px-2 py-0.5 text-xs text-secondary">{t.brainDump.categories[item.category]}</span>

                <button
                  type="button"
                  data-item-id={item.id}
                  aria-label={`${t.brainDump.deleteAria}: ${item.text}`}
                  onClick={handleDeleteClick}
                  className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-secondary hover:bg-danger/15 hover:text-danger"
                >
                  <SystemVectorIcon name="trash" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
});
