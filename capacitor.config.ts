import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim() || "https://snooze-routine.vercel.app";

const config: CapacitorConfig = {
  appId: "com.snoozeroutine.app",
  appName: "SnoozeRoutine",
  webDir: "capacitor-shell",
  backgroundColor: "#101014",
  server: {
    url: serverUrl,
    cleartext: false,
    allowNavigation: ["snooze-routine.vercel.app", "*.vercel.app", "localhost", "10.0.2.2"],
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_snooze",
      iconColor: "#5E6AD2",
    },
  },
};

export default config;
