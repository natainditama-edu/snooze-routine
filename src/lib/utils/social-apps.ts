import type { SocialAppId } from "../types";

export const DOOMSCROLL_SOCIAL_APPS: SocialAppId[] = ["tiktok", "instagram", "youtube", "x", "threads", "facebook", "reddit", "snapchat", "pinterest", "twitch"];

export const OPTIONAL_CHAT_APPS: SocialAppId[] = ["whatsapp", "telegram", "discord", "line"];

export const DEFAULT_LOCKED_APPS: SocialAppId[] = [...DOOMSCROLL_SOCIAL_APPS];

export const ALL_SOCIAL_APPS: SocialAppId[] = [...DOOMSCROLL_SOCIAL_APPS, ...OPTIONAL_CHAT_APPS];

export const SOCIAL_APP_NAMES: Record<SocialAppId, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  threads: "Threads",
  facebook: "Facebook",
  reddit: "Reddit",
  snapchat: "Snapchat",
  pinterest: "Pinterest",
  twitch: "Twitch",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  discord: "Discord",
  line: "LINE",
};

export const SOCIAL_APP_URLS: Record<SocialAppId, string> = {
  tiktok: "https://www.tiktok.com",
  instagram: "https://www.instagram.com",
  youtube: "https://www.youtube.com",
  x: "https://x.com",
  threads: "https://www.threads.net",
  facebook: "https://www.facebook.com",
  reddit: "https://www.reddit.com",
  snapchat: "https://www.snapchat.com",
  pinterest: "https://www.pinterest.com",
  twitch: "https://www.twitch.tv",
  whatsapp: "https://web.whatsapp.com",
  telegram: "https://web.telegram.org",
  discord: "https://discord.com/app",
  line: "https://line.me",
};
