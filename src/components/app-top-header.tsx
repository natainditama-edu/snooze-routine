"use client";

import React, { memo, useCallback, useId, useMemo } from "react";
import { SUPPORTED_LOCALES, useI18n } from "@/lib/i18n/context";
import type { Locale } from "@/lib/types";
import { BrandLogoMark } from "./brand-logo-mark";
import { SystemVectorIcon } from "./system-vector-icon";

interface AppTopHeaderProps {
  clockTime: string;
}

export const AppTopHeader = memo(function AppTopHeader({ clockTime }: AppTopHeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const langSelectId = useId();

  const handleLocaleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setLocale(e.target.value as Locale);
    },
    [setLocale],
  );

  const localeOptionNodes = useMemo(
    () =>
      SUPPORTED_LOCALES.map((loc) => (
        <option key={loc.code} value={loc.code}>
          {loc.nativeName}
        </option>
      )),
    [],
  );

  return (
    <header className="sticky top-0 z-20 border-b border-subtle bg-canvas px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogoMark className="h-7 w-7 shrink-0 rounded-md" />
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-sm font-semibold tracking-[-0.02em] text-primary">{t.appName}</span>
            <span className="shrink-0 font-mono text-xs tabular-nums text-secondary">{clockTime}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center">
          <label htmlFor={langSelectId} className="sr-only">
            {t.settings.languageTitle}
          </label>
          <div className="relative">
            <select
              id={langSelectId}
              value={locale}
              onChange={handleLocaleChange}
              className="h-8 appearance-none rounded-md border border-control bg-card pl-2.5 pr-8 py-1 text-xs font-medium text-primary transition-colors duration-100 hover:border-primary"
            >
              {localeOptionNodes}
            </select>
            <SystemVectorIcon name="chevron-down" className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-secondary" />
          </div>
        </div>
      </div>
    </header>
  );
});
