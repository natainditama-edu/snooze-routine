import type { Locale } from "../types";
import type { TranslationDictionary } from "./types";
import { enDictionary } from "./locales/en";
import { esDictionary } from "./locales/es";
import { idDictionary } from "./locales/id";
import { jaDictionary } from "./locales/ja";
import { zhDictionary } from "./locales/zh";

export const DEFAULT_LOCALE: Locale = "id";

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

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined ? String(val) : `{${key}}`;
  });
}

export function getDictionary(locale: Locale): TranslationDictionary {
  return DICTIONARIES[locale] ?? idDictionary;
}
