import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.snoozeroutine.app",
  appName: "SnoozeRoutine",
  webDir: "capacitor-shell",
  backgroundColor: "#101014",
  server: {
    ...(serverUrl ? { url: serverUrl } : {}),
    cleartext: true,
    allowNavigation: ["localhost", "10.0.2.2", "192.168.*.*", "*.ngrok-free.app", "*.ngrok.app", "*.vercel.app"],
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_snooze",
      iconColor: "#5E6AD2",
    },
  },
};

export default config;
