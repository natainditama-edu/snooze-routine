import type { Metadata, MetadataRoute, Viewport } from "next";
import { getDictionary } from "../i18n/dictionaries";
import type { Locale } from "../types";
import { HTML_LANG_MAP, OG_LOCALE_MAP } from "./locale-detection";

export const BRAND_COLORS = {
  canvas: "#101014",
  card: "#1B1B25",
  elevated: "#1F1F2E",
  borderSubtle: "#2C2C3A",
  brand: "#5E6AD2",
  brandStroke: "#6E79D6",
  success: "#3DD68C",
} as const;

export const BRAND_ICON_PATHS = {
  icon192Svg: "/icon-192.svg",
  icon512Svg: "/icon-512.svg",
  icon192Png: "/icon-192.png",
  icon512Png: "/icon-512.png",
  badge96Png: "/badge-96.png",
} as const;

export function resolveMetadataBase(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    try {
      return new URL(configuredUrl);
    } catch {
      // Fallback to localhost origin when env URL is malformed
    }
  }
  return new URL("http://localhost:3000");
}

export function buildBrandViewport(): Viewport {
  return {
    themeColor: BRAND_COLORS.canvas,
    colorScheme: "dark",
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
    viewportFit: "cover",
  };
}

export function buildLocalizedMetadata(locale: Locale): Metadata {
  const dict = getDictionary(locale);
  const meta = dict.metadata;
  const ogLocale = OG_LOCALE_MAP[locale];
  const alternateOgLocales = (Object.keys(OG_LOCALE_MAP) as Locale[]).filter((code) => code !== locale).map((code) => OG_LOCALE_MAP[code]);

  return {
    metadataBase: resolveMetadataBase(),
    title: {
      default: meta.titleDefault,
      template: meta.titleTemplate,
    },
    description: meta.description,
    applicationName: meta.applicationName,
    keywords: meta.keywords,
    category: meta.category,
    manifest: "/manifest.webmanifest",
    authors: [{ name: "Ahmad Riski Kurniawan" }, { name: "Nyoman Candra Nata Inditama" }],
    creator: meta.applicationName,
    publisher: meta.applicationName,
    formatDetection: {
      telephone: false,
      email: false,
      address: false,
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: meta.shortName,
    },
    icons: {
      icon: [
        {
          url: BRAND_ICON_PATHS.icon192Png,
          sizes: "192x192",
          type: "image/png",
        },
        {
          url: BRAND_ICON_PATHS.icon512Png,
          sizes: "512x512",
          type: "image/png",
        },
        {
          url: BRAND_ICON_PATHS.icon192Svg,
          sizes: "192x192",
          type: "image/svg+xml",
        },
      ],
      shortcut: [
        {
          url: BRAND_ICON_PATHS.icon192Png,
          sizes: "192x192",
          type: "image/png",
        },
      ],
      apple: [
        {
          url: BRAND_ICON_PATHS.icon192Png,
          sizes: "192x192",
          type: "image/png",
        },
        {
          url: BRAND_ICON_PATHS.icon512Png,
          sizes: "512x512",
          type: "image/png",
        },
      ],
    },
    openGraph: {
      type: "website",
      siteName: meta.applicationName,
      title: meta.ogTitle,
      description: meta.ogDescription,
      locale: ogLocale,
      alternateLocale: alternateOgLocales,
      images: [
        {
          url: BRAND_ICON_PATHS.icon512Png,
          width: 512,
          height: 512,
          alt: meta.ogImageAlt,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary",
      title: meta.ogTitle,
      description: meta.ogDescription,
      images: [BRAND_ICON_PATHS.icon512Png],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function buildLocalizedManifest(locale: Locale): MetadataRoute.Manifest {
  const dict = getDictionary(locale);
  const meta = dict.metadata;

  return {
    id: "/",
    name: meta.manifestName,
    short_name: meta.shortName,
    description: meta.manifestDescription,
    lang: HTML_LANG_MAP[locale],
    dir: "ltr",
    categories: ["health", "lifestyle", "productivity"],
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND_COLORS.canvas,
    theme_color: BRAND_COLORS.canvas,
    prefer_related_applications: false,
    icons: [
      {
        src: BRAND_ICON_PATHS.icon192Png,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: BRAND_ICON_PATHS.icon512Png,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: BRAND_ICON_PATHS.icon512Png,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: BRAND_ICON_PATHS.badge96Png,
        sizes: "96x96",
        type: "image/png",
        purpose: "monochrome",
      },
      {
        src: BRAND_ICON_PATHS.icon192Svg,
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: BRAND_ICON_PATHS.icon512Svg,
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: meta.shortcutSleepName,
        short_name: meta.shortcutSleepShort,
        description: meta.shortcutSleepDesc,
        url: "/?tab=sleep",
        icons: [
          {
            src: BRAND_ICON_PATHS.icon192Png,
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: meta.shortcutStatsName,
        short_name: meta.shortcutStatsShort,
        description: meta.shortcutStatsDesc,
        url: "/?tab=stats",
        icons: [
          {
            src: BRAND_ICON_PATHS.icon192Png,
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: meta.shortcutSettingsName,
        short_name: meta.shortcutSettingsShort,
        description: meta.shortcutSettingsDesc,
        url: "/?tab=settings",
        icons: [
          {
            src: BRAND_ICON_PATHS.icon192Png,
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
