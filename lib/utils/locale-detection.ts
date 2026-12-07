import type { Locale } from "../types";

export const LOCALE_COOKIE_NAME = "snooze_locale";

const VALID_LOCALE_SET = new Set<Locale>(["id", "en", "zh", "es", "ja"]);

export const HTML_LANG_MAP: Record<Locale, string> = {
  id: "id",
  en: "en",
  zh: "zh-CN",
  es: "es",
  ja: "ja",
};

export const OG_LOCALE_MAP: Record<Locale, string> = {
  id: "id_ID",
  en: "en_US",
  zh: "zh_CN",
  es: "es_ES",
  ja: "ja_JP",
};

export function isValidLocale(value: unknown): value is Locale {
  return typeof value === "string" && VALID_LOCALE_SET.has(value as Locale);
}

export function resolveSupportedLocale(cookieLocale?: string | null, acceptLanguageHeader?: string | null, fallback: Locale = "id"): Locale {
  if (cookieLocale && isValidLocale(cookieLocale.trim().toLowerCase())) {
    return cookieLocale.trim().toLowerCase() as Locale;
  }

  if (acceptLanguageHeader) {
    const candidates = acceptLanguageHeader
      .split(",")
      .map((part) => part.split(";")[0]?.trim().toLowerCase() ?? "")
      .filter(Boolean);

    for (const tag of candidates) {
      const primary = tag.split("-")[0] ?? "";
      if (isValidLocale(primary)) {
        return primary;
      }
    }
  }

  return fallback;
}

export function persistLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined" || !isValidLocale(locale)) return;
  document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
