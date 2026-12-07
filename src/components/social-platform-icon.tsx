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
    }
  }, [appId]);

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" onClick={onClick ? handleClick : undefined} className={className}>
      {glyphContent}
    </svg>
  );
});
