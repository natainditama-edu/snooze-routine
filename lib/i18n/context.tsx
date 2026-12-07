"use client";

import React, { createContext, useContext, useMemo } from "react";
import type { Locale } from "../types";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, formatTemplate, getDictionary } from "./dictionaries";
import type { TranslationDictionary } from "./types";

export { DEFAULT_LOCALE, SUPPORTED_LOCALES, formatTemplate, getDictionary };

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslationDictionary;
  format: (template: string, vars: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ locale, setLocale, children }: { locale: Locale; setLocale: (next: Locale) => void; children: React.ReactNode }) {
  const value = useMemo<I18nContextValue>(() => {
    return {
      locale,
      setLocale,
      t: getDictionary(locale),
      format: formatTemplate,
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
