"use client";

import React, { useEffect, useId, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { dispatchPwaNotification, requestNotificationPermission } from "@/lib/pwa";
import { AlertTriangleIcon, BellIcon, CameraIcon, CheckIcon, MicIcon } from "./icons";

type PermState = "prompt" | "granted" | "denied";

interface OnboardingViewProps {
  bedtimeStart: string;
  bedtimeEnd: string;
  onChangeSchedule: (start: string, end: string) => void;
  onCompleteOnboarding: (notificationsGranted: boolean) => void;
}

export function OnboardingView({ bedtimeStart, bedtimeEnd, onChangeSchedule, onCompleteOnboarding }: OnboardingViewProps) {
  const { t } = useI18n();
  const baseId = useId();

  const [cameraPerm, setCameraPerm] = useState<PermState>("prompt");
  const [micPerm, setMicPerm] = useState<PermState>("prompt");
  const [notifPerm, setNotifPerm] = useState<PermState>("prompt");
  const [busyKey, setBusyKey] = useState<"all" | "camera" | "mic" | "notif" | null>(null);

  useEffect(() => {
    const checkExisting = async () => {
      await Promise.resolve();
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
    };

    void checkExisting();
  }, []);

  const requestCamera = async (): Promise<PermState> => {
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
  };

  const requestMic = async (): Promise<PermState> => {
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
  };

  const requestNotif = async (): Promise<PermState> => {
    const res = await requestNotificationPermission();
    const mapped: PermState = res === "granted" ? "granted" : res === "denied" ? "denied" : "prompt";
    setNotifPerm(mapped);
    if (mapped === "granted") {
      await dispatchPwaNotification(t.notifications.enabledTitle, t.notifications.enabledBody, "snooze-onboarding");
    }
    return mapped;
  };

  const handleGrantAll = async () => {
    setBusyKey("all");
    try {
      if (cameraPerm !== "granted") await requestCamera();
      if (micPerm !== "granted") await requestMic();
      if (notifPerm !== "granted") await requestNotif();
    } finally {
      setBusyKey(null);
    }
  };

  const handleSingleRequest = async (kind: "camera" | "mic" | "notif") => {
    setBusyKey(kind);
    try {
      if (kind === "camera") await requestCamera();
      if (kind === "mic") await requestMic();
      if (kind === "notif") await requestNotif();
    } finally {
      setBusyKey(null);
    }
  };

  const allGranted = cameraPerm === "granted" && micPerm === "granted" && notifPerm === "granted";
  const anyDenied = cameraPerm === "denied" || micPerm === "denied" || notifPerm === "denied";

  const rows: Array<{
    key: "camera" | "mic" | "notif";
    title: string;
    desc: string;
    state: PermState;
    icon: React.ReactNode;
  }> = [
    {
      key: "camera",
      title: t.onboarding.cameraTitle,
      desc: t.onboarding.cameraDesc,
      state: cameraPerm,
      icon: <CameraIcon className="h-4.5 w-4.5 text-accent" />,
    },
    {
      key: "mic",
      title: t.onboarding.micTitle,
      desc: t.onboarding.micDesc,
      state: micPerm,
      icon: <MicIcon className="h-4.5 w-4.5 text-accent" />,
    },
    {
      key: "notif",
      title: t.onboarding.notifTitle,
      desc: t.onboarding.notifDesc,
      state: notifPerm,
      icon: <BellIcon className="h-4.5 w-4.5 text-accent" />,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-lg space-y-5 py-2">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-primary">{t.onboarding.title}</h1>
        <p className="text-sm leading-relaxed text-secondary">{t.onboarding.subtitle}</p>
      </div>

      <section className="rounded-lg border border-subtle bg-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-primary">{t.onboarding.permissionsTitle}</h2>
          {!allGranted && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleGrantAll()}
              className="min-h-11 rounded-md border border-accent bg-brand/20 px-3 text-xs font-medium text-primary transition-colors duration-100 hover:bg-brand/30 disabled:opacity-50"
            >
              {busyKey === "all" ? t.onboarding.requestingBtn : t.onboarding.grantAllBtn}
            </button>
          )}
        </div>

        <ul className="divide-y divide-subtle rounded-lg border border-subtle bg-canvas overflow-hidden">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-card">{row.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-primary">{row.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-secondary">{row.desc}</p>
                </div>
              </div>

              <div className="shrink-0">
                {row.state === "granted" ? (
                  <span className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-success/50 bg-success/15 px-3 text-xs font-medium text-success">
                    <CheckIcon className="h-3.5 w-3.5" />
                    <span>{t.onboarding.statusGranted}</span>
                  </span>
                ) : row.state === "denied" ? (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void handleSingleRequest(row.key)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-danger bg-danger/15 px-3 text-xs font-medium text-danger hover:bg-danger/25 disabled:opacity-50"
                  >
                    <AlertTriangleIcon className="h-3.5 w-3.5" />
                    <span>{t.onboarding.statusDenied}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void handleSingleRequest(row.key)}
                    className="min-h-11 rounded-md border border-control bg-card px-3 text-xs font-medium text-primary hover:border-primary active:bg-chip disabled:opacity-50"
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
              onChange={(e) => onChangeSchedule(e.target.value, bedtimeEnd)}
              className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 font-mono text-sm text-primary"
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
              onChange={(e) => onChangeSchedule(bedtimeStart, e.target.value)}
              className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 font-mono text-sm text-primary"
            />
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => onCompleteOnboarding(notifPerm === "granted")}
        className="min-h-11 w-full rounded-md bg-brand px-4 text-sm font-medium text-on-brand shadow-brand transition-colors duration-100 hover:bg-brand-hover active:bg-brand-active"
      >
        {t.onboarding.finishBtn}
      </button>
    </div>
  );
}
