import React, { Suspense } from "react";
import type { Metadata } from "next";
import { fetchServerBootstrap, resolveRequestLocale, type ServerBootstrapData } from "@/lib/ai/server-bootstrap";
import { DEFAULT_LOCALE } from "@/lib/i18n/dictionaries";
import { buildLocalizedMetadata } from "@/lib/utils/brand-metadata";
import { DEFAULT_LOCKED_APPS } from "@/lib/utils/social-apps";
import { DEFAULT_MUSIC_PRESETS } from "@/lib/utils/state-storage";
import { SnoozeRoutineShell } from "@/components/snooze-routine-shell";

const FALLBACK_BOOTSTRAP: ServerBootstrapData = {
  initialLocale: DEFAULT_LOCALE,
  initialTab: "sleep",
  serverKeysCount: 0,
  aiValidationReady: false,
  defaultMusicPresets: DEFAULT_MUSIC_PRESETS,
  defaultLockedApps: DEFAULT_LOCKED_APPS,
  cloudSyncReady: false,
  hasDeviceCookie: false,
  initialSyncCode: null,
  initialCloudUpdatedAt: null,
  initialCloudState: null,
  serverNowTimestamp: 0,
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestLocale();
  return buildLocalizedMetadata(locale);
}

async function ServerRoutineBootstrap({ searchParamsPromise }: { searchParamsPromise: PageProps<"/">["searchParams"] }) {
  const resolvedParams = await searchParamsPromise;
  const bootstrap = await fetchServerBootstrap(resolvedParams?.tab);
  return <SnoozeRoutineShell bootstrap={bootstrap} />;
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<SnoozeRoutineShell bootstrap={FALLBACK_BOOTSTRAP} />}>
      <ServerRoutineBootstrap searchParamsPromise={searchParams} />
    </Suspense>
  );
}
