"use client";

import React, { memo, useCallback, useEffect, useId, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { getNativeLockerStatus, isCapacitorAndroid, openNativeOverlaySettings, openNativeUsageAccessSettings, requestNativeMediaPermissions } from "@/lib/utils/capacitor-bridge";
import { dispatchPwaNotification, requestNotificationPermission } from "@/lib/utils/pwa-client";
import { SystemVectorIcon, type SystemIconName } from "./system-vector-icon";

type PermState = "prompt" | "granted" | "denied";
type PermKind = "camera" | "mic" | "notif" | "usage" | "overlay";

interface DeviceOnboardingViewProps {
  bedtimeStart: string;
  bedtimeEnd: string;
  onChangeSchedule: (start: string, end: string) => void;
  onCompleteOnboarding: (notificationsGranted: boolean) => void;
}

export const DeviceOnboardingView = memo(function DeviceOnboardingView({ bedtimeStart, bedtimeEnd, onChangeSchedule, onCompleteOnboarding }: DeviceOnboardingViewProps) {
  const { t } = useI18n();
  const baseId = useId();

  const [nativeAndroid, setNativeAndroid] = useState<boolean>(false);
  const [cameraPerm, setCameraPerm] = useState<PermState>("prompt");
  const [micPerm, setMicPerm] = useState<PermState>("prompt");
  const [notifPerm, setNotifPerm] = useState<PermState>("prompt");
  const [usagePerm, setUsagePerm] = useState<PermState>("prompt");
  const [overlayPerm, setOverlayPerm] = useState<PermState>("prompt");
  const [busyKey, setBusyKey] = useState<"all" | PermKind | null>(null);

  const refreshPermissions = useCallback(async () => {
    await Promise.resolve();
    const runningOnAndroid = isCapacitorAndroid();
    setNativeAndroid(runningOnAndroid);

    if (runningOnAndroid) {
      const nativeStatus = await getNativeLockerStatus();
      if (nativeStatus.cameraGranted) setCameraPerm("granted");
      if (nativeStatus.microphoneGranted) setMicPerm("granted");

      setNotifPerm((prev) => (nativeStatus.notificationsGranted ? "granted" : prev === "denied" ? "denied" : "prompt"));
      setUsagePerm(nativeStatus.usageAccessGranted ? "granted" : "prompt");
      setOverlayPerm(nativeStatus.overlayPermissionGranted ? "granted" : "prompt");
      return;
    }

    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "granted") setNotifPerm("granted");
      else if (Notification.permission === "denied") setNotifPerm("denied");
    }

    if (typeof navigator === "undefined" || !("permissions" in navigator)) {
      return;
    }

    try {
      const camStatus = await navigator.permissions.query({
        name: "camera" as PermissionName,
      });

      if (camStatus.state === "granted" || camStatus.state === "denied") {
        setCameraPerm(camStatus.state);
      }
    } catch {
      // Browser does not support querying camera permission before request
    }

    try {
      const micStatus = await navigator.permissions.query({
        name: "microphone" as PermissionName,
      });

      if (micStatus.state === "granted" || micStatus.state === "denied") {
        setMicPerm(micStatus.state);
      }
    } catch {
      // Browser does not support querying microphone permission before request
    }
  }, []);

  useEffect(() => {
    void refreshPermissions();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshPermissions();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [refreshPermissions]);

  const requestCamera = useCallback(async (): Promise<PermState> => {
    if (isCapacitorAndroid()) {
      const nativeRes = await requestNativeMediaPermissions();
      if (nativeRes) {
        const nextCam: PermState = nativeRes.cameraGranted ? "granted" : "denied";
        setCameraPerm(nextCam);
        if (nativeRes.microphoneGranted) setMicPerm("granted");
        return nextCam;
      }
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraPerm("denied");
      return "denied";
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      stream.getTracks().forEach((track) => track.stop());
      setCameraPerm("granted");
      return "granted";
    } catch {
      setCameraPerm("denied");
      return "denied";
    }
  }, []);

  const requestMic = useCallback(async (): Promise<PermState> => {
    if (isCapacitorAndroid()) {
      const nativeRes = await requestNativeMediaPermissions();
      if (nativeRes) {
        const nextMic: PermState = nativeRes.microphoneGranted ? "granted" : "denied";
        setMicPerm(nextMic);
        if (nativeRes.cameraGranted) setCameraPerm("granted");
        return nextMic;
      }
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicPerm("denied");
      return "denied";
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });

      stream.getTracks().forEach((track) => track.stop());
      setMicPerm("granted");
      return "granted";
    } catch {
      setMicPerm("denied");
      return "denied";
    }
  }, []);

  const requestNotif = useCallback(async (): Promise<PermState> => {
    const res = await requestNotificationPermission();
    const mapped: PermState = res === "granted" ? "granted" : res === "denied" ? "denied" : "prompt";

    setNotifPerm(mapped);
    if (mapped === "granted") {
      await dispatchPwaNotification(t.notifications.enabledTitle, t.notifications.enabledBody, "snooze-onboarding");
    }

    return mapped;
  }, [t]);

  const requestUsageAccess = useCallback(async () => {
    await openNativeUsageAccessSettings();
  }, []);

  const requestOverlayAccess = useCallback(async () => {
    await openNativeOverlaySettings();
  }, []);

  const handleGrantAll = useCallback(async () => {
    setBusyKey("all");

    try {
      if (cameraPerm !== "granted") await requestCamera();
      if (micPerm !== "granted") await requestMic();
      if (notifPerm !== "granted") await requestNotif();
      if (nativeAndroid && usagePerm !== "granted") {
        await requestUsageAccess();
      } else if (nativeAndroid && overlayPerm !== "granted") {
        await requestOverlayAccess();
      }
    } finally {
      setBusyKey(null);
    }
  }, [cameraPerm, micPerm, nativeAndroid, notifPerm, overlayPerm, requestCamera, requestMic, requestNotif, requestOverlayAccess, requestUsageAccess, usagePerm]);

  const handleSingleRequestClick = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      const kind = e.currentTarget.dataset.permKind as PermKind | undefined;

      if (!kind) return;
      setBusyKey(kind);

      try {
        if (kind === "camera") await requestCamera();
        if (kind === "mic") await requestMic();
        if (kind === "notif") await requestNotif();
        if (kind === "usage") await requestUsageAccess();
        if (kind === "overlay") await requestOverlayAccess();
      } finally {
        setBusyKey(null);
      }
    },
    [requestCamera, requestMic, requestNotif, requestOverlayAccess, requestUsageAccess],
  );

  const handleStartTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChangeSchedule(e.target.value, bedtimeEnd);
    },
    [bedtimeEnd, onChangeSchedule],
  );

  const handleEndTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChangeSchedule(bedtimeStart, e.target.value);
    },
    [bedtimeStart, onChangeSchedule],
  );

  const handleFinishClick = useCallback(() => {
    onCompleteOnboarding(notifPerm === "granted");
  }, [notifPerm, onCompleteOnboarding]);

  const allGranted = useMemo(
    () => cameraPerm === "granted" && micPerm === "granted" && notifPerm === "granted" && (!nativeAndroid || (usagePerm === "granted" && overlayPerm === "granted")),
    [cameraPerm, micPerm, nativeAndroid, notifPerm, overlayPerm, usagePerm],
  );
  const anyDenied = useMemo(() => cameraPerm === "denied" || micPerm === "denied" || notifPerm === "denied", [cameraPerm, micPerm, notifPerm]);

  const rows = useMemo<
    Array<{
      key: PermKind;
      title: string;
      desc: string;
      state: PermState;
      iconName: SystemIconName;
    }>
  >(() => {
    const baseRows: Array<{
      key: PermKind;
      title: string;
      desc: string;
      state: PermState;
      iconName: SystemIconName;
    }> = [
      {
        key: "camera",
        title: t.onboarding.cameraTitle,
        desc: t.onboarding.cameraDesc,
        state: cameraPerm,
        iconName: "camera",
      },
      {
        key: "mic",
        title: t.onboarding.micTitle,
        desc: t.onboarding.micDesc,
        state: micPerm,
        iconName: "mic",
      },
      {
        key: "notif",
        title: t.onboarding.notifTitle,
        desc: t.onboarding.notifDesc,
        state: notifPerm,
        iconName: "bell",
      },
    ];

    if (nativeAndroid) {
      baseRows.push(
        {
          key: "usage",
          title: t.onboarding.usageTitle,
          desc: t.onboarding.usageDesc,
          state: usagePerm,
          iconName: "lock",
        },
        {
          key: "overlay",
          title: t.onboarding.overlayTitle,
          desc: t.onboarding.overlayDesc,
          state: overlayPerm,
          iconName: "moon-lock",
        },
      );
    }

    return baseRows;
  }, [cameraPerm, micPerm, nativeAndroid, notifPerm, overlayPerm, t, usagePerm]);

  return (
    <div className="mx-auto w-full max-w-lg space-y-5 py-2">
      <div className="flex items-start gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-[-0.03em] text-primary sm:text-2xl">{t.onboarding.title}</h1>
          <p className="text-sm leading-relaxed text-secondary">{t.onboarding.subtitle}</p>
        </div>
      </div>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-primary">{t.onboarding.permissionsTitle}</h2>
          {!allGranted && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleGrantAll()}
              className="h-9 rounded-md border border-accent bg-brand/20 px-3 text-xs font-medium text-primary transition-colors duration-100 hover:bg-brand/30 disabled:opacity-50"
            >
              {busyKey === "all" ? t.onboarding.requestingBtn : t.onboarding.grantAllBtn}
            </button>
          )}
        </div>

        <ul className="divide-y divide-subtle overflow-hidden rounded-lg border border-subtle bg-canvas">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-card text-accent">
                  <SystemVectorIcon name={row.iconName} className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-primary">{row.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-secondary">{row.desc}</p>
                </div>
              </div>

              <div className="shrink-0">
                {row.state === "granted" ? (
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-success/50 bg-success/15 px-2.5 text-xs font-medium text-success">
                    <SystemVectorIcon name="check" className="h-3.5 w-3.5" />
                    <span>{t.onboarding.statusGranted}</span>
                  </span>
                ) : row.state === "denied" ? (
                  <button
                    type="button"
                    data-perm-kind={row.key}
                    disabled={busyKey !== null}
                    onClick={(e) => void handleSingleRequestClick(e)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-danger bg-danger/15 px-2.5 text-xs font-medium text-danger hover:bg-danger/25 disabled:opacity-50"
                  >
                    <SystemVectorIcon name="alert-triangle" className="h-3.5 w-3.5" />
                    <span>{t.onboarding.statusDenied}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-perm-kind={row.key}
                    disabled={busyKey !== null}
                    onClick={(e) => void handleSingleRequestClick(e)}
                    className="h-9 rounded-md border border-control bg-card px-3 text-xs font-medium text-primary hover:border-primary active:bg-chip disabled:opacity-50"
                  >
                    {busyKey === row.key ? t.onboarding.requestingBtn : t.onboarding.allowBtn}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        {anyDenied && (
          <p role="status" className="rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning">
            {t.onboarding.deniedHelp}
          </p>
        )}
      </section>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <h2 className="text-base font-semibold text-primary">{t.onboarding.scheduleTitle}</h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${baseId}-onb-start`} className="block text-xs font-medium text-secondary">
              {t.settings.startLabel}
            </label>
            <input
              id={`${baseId}-onb-start`}
              type="time"
              value={bedtimeStart}
              onChange={handleStartTimeChange}
              className="mt-1 h-9 w-full rounded-md border border-control bg-canvas px-2.5 py-1 font-mono text-sm text-primary"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-onb-end`} className="block text-xs font-medium text-secondary">
              {t.settings.endLabel}
            </label>
            <input
              id={`${baseId}-onb-end`}
              type="time"
              value={bedtimeEnd}
              onChange={handleEndTimeChange}
              className="mt-1 h-9 w-full rounded-md border border-control bg-canvas px-2.5 py-1 font-mono text-sm text-primary"
            />
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={handleFinishClick}
        className="min-h-10 w-full rounded-md bg-brand px-4 text-sm font-medium text-on-brand shadow-brand transition-colors duration-100 hover:bg-brand-hover active:bg-brand-active"
      >
        {t.onboarding.finishBtn}
      </button>
    </div>
  );
});
