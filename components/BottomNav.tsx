"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import type { NavTab } from "@/lib/types";
import { ChartBarIcon, MoonLockIcon, SlidersIcon } from "./icons";

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const { t } = useI18n();

  const items: Array<{
    id: NavTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "sleep",
      label: t.nav.sleep,
      icon: <MoonLockIcon className="h-4.5 w-4.5" />,
    },
    {
      id: "stats",
      label: t.nav.stats,
      icon: <ChartBarIcon className="h-4.5 w-4.5" />,
    },
    {
      id: "settings",
      label: t.nav.settings,
      icon: <SlidersIcon className="h-4.5 w-4.5" />,
    },
  ];

  return (
    <nav aria-label="Primary" className="fixed bottom-0 left-0 right-0 z-30 border-t border-subtle bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid max-w-2xl grid-cols-3 gap-2 px-3 py-2">
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onChangeTab(item.id)}
              className={`relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors duration-100 ${
                active ? "border border-brand bg-brand/15 text-primary" : "border border-transparent text-secondary hover:bg-elevated hover:text-primary active:bg-chip"
              }`}
            >
              {active && <span className="absolute top-0 h-0.5 w-7 rounded-full bg-accent" />}
              <span className={active ? "text-accent" : "text-secondary"}>{item.icon}</span>
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
