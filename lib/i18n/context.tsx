"use client";

import React, { createContext, useContext, useMemo } from "react";
import type { Locale } from "../types";
import type { TranslationDictionary } from "./types";
import { idDictionary } from "./locales/id";
import { enDictionary } from "./locales/en";
import { zhDictionary } from "./locales/zh";
import { esDictionary } from "./locales/es";
import { jaDictionary } from "./locales/ja";

export const SUPPORTED_LOCALES: Array<{ code: Locale; nativeName: string }> = [
  { code: "id", nativeName: "Bahasa Indonesia" },
  { code: "en", nativeName: "English" },
  { code: "zh", nativeName: "简体中文" },
  { code: "es", nativeName: "Español" },
  { code: "ja", nativeName: "日本語" },
];

const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  id: idDictionary,
  en: enDictionary,
  zh: zhDictionary,
  es: esDictionary,
  ja: jaDictionary,
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslationDictionary;
  format: (template: string, vars: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined ? String(val) : `{${key}}`;
  });
}

export function getDictionary(locale: Locale): TranslationDictionary {
  return DICTIONARIES[locale] ?? idDictionary;
}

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
