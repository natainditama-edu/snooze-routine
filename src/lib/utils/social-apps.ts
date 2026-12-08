import type { SocialAppId } from "../types";

export const ALL_SOCIAL_APPS: SocialAppId[] = ["tiktok", "instagram", "youtube", "x", "threads", "facebook"];

export const SOCIAL_APP_NAMES: Record<SocialAppId, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  threads: "Threads",
  facebook: "Facebook",
};

export const SOCIAL_APP_URLS: Record<SocialAppId, string> = {
  tiktok: "https://www.tiktok.com",
  instagram: "https://www.instagram.com",
  youtube: "https://www.youtube.com",
  x: "https://x.com",
  threads: "https://www.threads.net",
  facebook: "https://www.facebook.com",
};
