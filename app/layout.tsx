import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { DEFAULT_LOCALE } from "@/lib/i18n/dictionaries";
import { buildBrandViewport, buildLocalizedMetadata } from "@/lib/utils/brand-metadata";
import { HTML_LANG_MAP } from "@/lib/utils/locale-detection";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const viewport: Viewport = buildBrandViewport();
export const metadata: Metadata = buildLocalizedMetadata(DEFAULT_LOCALE);

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={HTML_LANG_MAP[DEFAULT_LOCALE]} className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-canvas text-primary">{children}</body>
    </html>
  );
}
