"use client";

import React, { memo, useCallback, useMemo } from "react";

export type SystemIconName =
  | "moon-lock"
  | "chart-bar"
  | "sliders"
  | "music-note"
  | "lock"
  | "unlock"
  | "play"
  | "stop"
  | "plus"
  | "trash"
  | "check"
  | "alert-triangle"
  | "camera"
  | "mic"
  | "bell"
  | "download"
  | "chevron-down";

interface SystemVectorIconProps {
  name: SystemIconName;
  className?: string;
  onClick?: () => void;
}

export const SystemVectorIcon = memo(function SystemVectorIcon({ name, className = "h-4 w-4", onClick }: SystemVectorIconProps) {
  const handleClick = useCallback(() => {
    onClick?.();
  }, [onClick]);

  const iconSpec = useMemo(() => {
    switch (name) {
      case "play":
        return {
          filled: true,
          strokeWidth: "0",
          nodes: <polygon points="6 4 20 12 6 20 6 4" />,
        };
      case "stop":
        return {
          filled: true,
          strokeWidth: "0",
          nodes: <rect x="6" y="6" width="12" height="12" rx="2" />,
        };
      case "plus":
        return {
          filled: false,
          strokeWidth: "2",
          nodes: (
            <>
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </>
          ),
        };
      case "check":
        return {
          filled: false,
          strokeWidth: "3",
          nodes: <polyline points="20 6 9 17 4 12" />,
        };
      case "moon-lock":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              <rect x="14" y="14" width="7" height="6" rx="1.5" />
              <path d="M15.5 14v-1.5a2 2 0 0 1 4 0V14" />
            </>
          ),
        };
      case "chart-bar":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M3 3v18h18" />
              <rect x="7" y="11" width="3" height="6" rx="0.75" />
              <rect x="12" y="7" width="3" height="10" rx="0.75" />
              <rect x="17" y="4" width="3" height="13" rx="0.75" />
            </>
          ),
        };
      case "sliders":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <line x1="4" x2="4" y1="21" y2="14" />
              <line x1="4" x2="4" y1="10" y2="3" />
              <line x1="12" x2="12" y1="21" y2="12" />
              <line x1="12" x2="12" y1="8" y2="3" />
              <line x1="20" x2="20" y1="21" y2="16" />
              <line x1="20" x2="20" y1="12" y2="3" />
              <line x1="2" x2="6" y1="14" y2="14" />
              <line x1="10" x2="14" y1="8" y2="8" />
              <line x1="18" x2="22" y1="16" y2="16" />
            </>
          ),
        };
      case "music-note":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </>
          ),
        };
      case "lock":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </>
          ),
        };
      case "unlock":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 9.9-1" />
            </>
          ),
        };
      case "trash":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </>
          ),
        };
      case "alert-triangle":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </>
          ),
        };
      case "camera":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
              <circle cx="12" cy="13" r="3" />
            </>
          ),
        };
      case "mic":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </>
          ),
        };
      case "bell":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </>
          ),
        };
      case "download":
        return {
          filled: false,
          strokeWidth: "1.75",
          nodes: (
            <>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </>
          ),
        };
      case "chevron-down":
        return {
          filled: false,
          strokeWidth: "2",
          nodes: <polyline points="6 9 12 15 18 9" />,
        };
    }
  }, [name]);

  if (iconSpec.filled) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" onClick={onClick ? handleClick : undefined} className={className}>
        {iconSpec.nodes}
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSpec.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      onClick={onClick ? handleClick : undefined}
      className={className}
    >
      {iconSpec.nodes}
    </svg>
  );
});
