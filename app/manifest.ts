import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SnoozeRoutine - Night Anti-Doomscrolling Locker",
    short_name: "SnoozeRoutine",
    description: "Pengunci doomscrolling malam dengan 3-5 challenge validasi AI, pemutar musik mellow kustom, dan Brain Dump.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#101014",
    theme_color: "#101014",
    icons: [
      {
        src: "/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
