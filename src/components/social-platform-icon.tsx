"use client";

import React, { memo, useCallback, useMemo } from "react";
import type { SocialAppId } from "@/lib/types";

interface SocialPlatformIconProps {
  appId: SocialAppId;
  className?: string;
  onClick?: () => void;
}

export const SocialPlatformIcon = memo(function SocialPlatformIcon({ appId, className = "h-4 w-4", onClick }: SocialPlatformIconProps) {
  const handleClick = useCallback(() => {
    onClick?.();
  }, [onClick]);

  const glyphContent = useMemo(() => {
    switch (appId) {
      case "tiktok":
        return <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" strokeLinecap="round" strokeLinejoin="round" />;
      case "instagram":
        return (
          <>
            <rect width="18" height="18" x="3" y="3" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </>
        );
      case "youtube":
        return (
          <>
            <rect width="20" height="14" x="2" y="5" rx="4" />
            <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
          </>
        );
      case "x":
        return <path d="M4 4l16 16M20 4L4 20" strokeLinecap="round" />;
      case "threads":
        return <path d="M19 12a7 7 0 1 0-4 6.32M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 0v2.5a2.5 2.5 0 0 0 5 0V12" strokeLinecap="round" />;
      case "facebook":
        return <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" strokeLinecap="round" strokeLinejoin="round" />;
      case "reddit":
        return (
          <>
            <circle cx="12" cy="13" r="6.5" />
            <path d="M12 6.5L13.5 3.5L17 4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="4.8" r="1" fill="currentColor" stroke="none" />
            <circle cx="9.8" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
            <circle cx="14.2" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
            <path d="M9.5 15.5c1.5 1.1 3.5 1.1 5 0" strokeLinecap="round" />
          </>
        );
      case "snapchat":
        return (
          <path
            d="M12 3.5c-3.2 0-5.2 2.2-5.2 5.4v2.3c-1.2.4-2 .9-2 1.5s1 1 2 1.2c-.3 1.4-1.5 2.6-3 3.1.8.8 2.2 1 3.6 1 .9.9 2.7 1.5 4.6 1.5s3.7-.6 4.6-1.5c1.4 0 2.8-.2 3.6-1-1.5-.5-2.7-1.7-3-3.1 1-.2 2-.6 2-1.2s-.8-1.1-2-1.5V8.9c0-3.2-2-5.4-5.2-5.4Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case "pinterest":
        return (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M10.2 18.5L12 12.2M10.4 13.8c-.4-.8-.4-2 .2-3 .8-1.2 2.4-1.7 3.7-1 1.3.7 1.6 2.4.9 3.8-.6 1.2-2 1.7-3.1 1" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "twitch":
        return (
          <>
            <path d="M4 3h16v11l-4 4h-4l-3 3v-3H4V3Z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11 7.5v4M15.5 7.5v4" strokeLinecap="round" />
          </>
        );
      case "whatsapp":
        return (
          <>
            <path d="M20 11.5A8 8 0 0 1 8.3 18.6L4 19.8l1.2-4.1A8 8 0 1 1 20 11.5Z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.5 9.2c.3 1.8 2.1 3.6 3.9 3.9l1.1-.8 1.5.7c-.2 1.1-1.2 1.8-2.4 1.6-2.8-.5-5-2.7-5.5-5.5-.2-1.2.5-2.2 1.6-2.4l.7 1.5-.9 1Z" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "telegram":
        return <path d="M20.5 4.5L3.5 11.2l5.8 2.1 2.2 5.9 2.9-3.1 4.4 3.2 1.7-14.8ZM9.3 13.3l7.4-5.6" strokeLinecap="round" strokeLinejoin="round" />;
      case "discord":
        return (
          <>
            <path
              d="M8.5 7.5c2.2-.8 4.8-.8 7 0l1.5 1.1c1.3 2.5 1.8 5.2 1.5 7.9-1.5 1.1-3.1 1.7-4.8 2l-.9-1.5M15.5 7.5L14.8 6M8.5 7.5L9.2 6M8.5 7.5L7 8.6c-1.3 2.5-1.8 5.2-1.5 7.9 1.5 1.1 3.1 1.7 4.8 2l.9-1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="9.6" cy="13.2" r="1" fill="currentColor" stroke="none" />
            <circle cx="14.4" cy="13.2" r="1" fill="currentColor" stroke="none" />
          </>
        );
      case "line":
        return (
          <>
            <path d="M20 11.2c0-4.1-3.6-7.4-8-7.4s-8 3.3-8 7.4c0 3.6 2.9 6.7 6.8 7.3.4.1.9.4.8 1.2l-.2 1.1c0 .3.3.6.7.4 4.4-2.3 7.9-5.8 7.9-10Z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8.5 11.2h7" strokeLinecap="round" />
          </>
        );
    }
  }, [appId]);

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" onClick={onClick ? handleClick : undefined} className={className}>
      {glyphContent}
    </svg>
  );
});
