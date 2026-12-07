"use client";

import React, { memo, useCallback, useMemo } from "react";

interface BrandLogoMarkProps {
  className?: string;
  onClick?: () => void;
}

export const BrandLogoMark = memo(function BrandLogoMark({ className = "h-7 w-7", onClick }: BrandLogoMarkProps) {
  const resolvedClassName = useMemo(() => className.trim() || "h-7 w-7", [className]);

  const handleClick = useCallback(() => {
    onClick?.();
  }, [onClick]);

  return (
    <svg aria-hidden="true" viewBox="0 0 192 192" fill="none" onClick={onClick ? handleClick : undefined} className={resolvedClassName}>
      <rect width="192" height="192" rx="42" className="fill-canvas" />
      <rect x="8" y="8" width="176" height="176" rx="36" strokeWidth="4" className="stroke-subtle" />
      <path
        d="M96 42C72.8 42 54 60.8 54 84C54 107.2 72.8 126 96 126C106.5 126 116.1 122.1 123.5 115.7C106.7 115.1 93.2 101.3 93.2 84.3C93.2 68.1 105.5 54.8 121.3 53.1C114.1 46.2 105.5 42 96 42Z"
        className="fill-brand"
      />
      <rect x="104" y="106" width="44" height="38" rx="9" strokeWidth="5" className="fill-elevated stroke-brand-stroke" />
      <path d="M114 106V97C114 90.4 119.4 85 126 85C132.6 85 138 90.4 138 97V106" strokeWidth="5" strokeLinecap="round" className="stroke-brand-stroke" />
      <circle cx="126" cy="125" r="4.5" className="fill-success" />
    </svg>
  );
});
