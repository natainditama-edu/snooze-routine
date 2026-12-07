import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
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

export const viewport: Viewport = {
  themeColor: "#101014",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "SnoozeRoutine: Pengunci Scroll Malam & Rutinitas Tidur",
  description: "Aplikasi PWA pengunci media sosial malam hari dengan tantangan bertingkat, pemutar musik mellow, dan catatan Brain Dump.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SnoozeRoutine",
  },
  icons: {
    icon: "/icon-192.svg",
    apple: "/icon-192.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#101014] text-[#F1F1F4]">{children}</body>
    </html>
  );
}
