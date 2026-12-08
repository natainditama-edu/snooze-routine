"use client";

import React, { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { validateChallengeOnServer } from "@/lib/ai/validate-action";
import { useI18n } from "@/lib/i18n/context";
import type { AIValidationRequest, AIValidationResponse, ChallengeDefinition, SocialAppId } from "@/lib/types";
import { getNativeLockerStatus, isCapacitorAndroid, openNativeAppSystemSettings, requestNativeMediaPermissions } from "@/lib/utils/capacitor-bridge";
import { getChallengeSpec } from "@/lib/utils/challenge-catalog";
import { captureVideoSnapshot, encodeBlobBase64 } from "@/lib/utils/media-encoding";
import { getActiveChallengeSequence } from "@/lib/utils/sleep-metrics";
import { SOCIAL_APP_NAMES } from "@/lib/utils/social-apps";
import { SystemVectorIcon } from "./system-vector-icon";

interface ChallengeGateModalProps {
  bolosCount: number;
  unlockGrantMinutes: number;
  targetApp: SocialAppId | null;
  onGiveUpAndSleep: (stepReached: number) => void;
  onCompletedAllChallenges: (totalCompleted: number) => void;
}

type SensorPermState = "checking" | "prompt" | "granted" | "denied";

export const ChallengeGateModal = memo(function ChallengeGateModal({ bolosCount, unlockGrantMinutes, targetApp, onGiveUpAndSleep, onCompletedAllChallenges }: ChallengeGateModalProps) {
  const { locale, t, format } = useI18n();
  const baseId = useId();

  const [nativeAndroid, setNativeAndroid] = useState<boolean>(false);
  const [cameraPerm, setCameraPerm] = useState<SensorPermState>("checking");
  const [micPerm, setMicPerm] = useState<SensorPermState>("checking");
  const [requestingSensors, setRequestingSensors] = useState<boolean>(false);

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [sequence] = useState<ChallengeDefinition[]>(() => getActiveChallengeSequence(bolosCount));
  const currentChallenge = useMemo(() => sequence[stepIndex] ?? sequence[0], [sequence, stepIndex]);
  const currentSpec = useMemo(() => getChallengeSpec(currentChallenge.id), [currentChallenge.id]);
  const currentCopy = useMemo(() => currentSpec.copy[locale] ?? currentSpec.copy.en, [currentSpec, locale]);

  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<AIValidationResponse | null>(null);
  const [sensorWarning, setSensorWarning] = useState<string>("");

  const [typedOath, setTypedOath] = useState<string>("");
  const [reasonText, setReasonText] = useState<string>("");
  const [typoNotice, setTypoNotice] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const prevPixelsRef = useRef<Uint8ClampedArray | null>(null);
  const midFrameRef = useRef<string | undefined>(undefined);

  const [cameraStarted, setCameraStarted] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [micStarted, setMicStarted] = useState<boolean>(false);
  const [liveVolumeLevel, setLiveVolumeLevel] = useState<number>(0);

  const [orbitProgress, setOrbitProgress] = useState<number>(0);
  const [orbitDone, setOrbitDone] = useState<boolean>(false);
  const [isHoldingOrbit, setIsHoldingOrbit] = useState<boolean>(false);

  const recheckSensorPermissions = useCallback(async () => {
    const runningOnAndroid = isCapacitorAndroid();
    setNativeAndroid(runningOnAndroid);
    if (runningOnAndroid) {
      const status = await getNativeLockerStatus();
      setCameraPerm((prev) => (status.cameraGranted ? "granted" : prev === "denied" ? "denied" : "prompt"));
      setMicPerm((prev) => (status.microphoneGranted ? "granted" : prev === "denied" ? "denied" : "prompt"));
      return;
    }

    if (typeof navigator === "undefined") {
      setCameraPerm("denied");
      setMicPerm("denied");
      return;
    }

    if (!("permissions" in navigator) || typeof navigator.permissions?.query !== "function") {
      setCameraPerm((prev) => (prev === "granted" || prev === "denied" ? prev : "prompt"));
      setMicPerm((prev) => (prev === "granted" || prev === "denied" ? prev : "prompt"));
      return;
    }

    try {
      const camStatus = await navigator.permissions.query({
        name: "camera" as PermissionName,
      });
      setCameraPerm(camStatus.state);
    } catch {
      setCameraPerm((prev) => (prev === "granted" || prev === "denied" ? prev : "prompt"));
    }

    try {
      const micStatus = await navigator.permissions.query({
        name: "microphone" as PermissionName,
      });
      setMicPerm(micStatus.state);
    } catch {
      setMicPerm((prev) => (prev === "granted" || prev === "denied" ? prev : "prompt"));
    }
  }, []);

  useEffect(() => {
    let active = true;
    let camPermStatus: PermissionStatus | null = null;
    let micPermStatus: PermissionStatus | null = null;

    const syncAndSubscribe = async () => {
      await recheckSensorPermissions();

      if (isCapacitorAndroid() || typeof navigator === "undefined" || !("permissions" in navigator)) {
        return;
      }

      try {
        const cam = await navigator.permissions.query({ name: "camera" as PermissionName });
        if (active) {
          camPermStatus = cam;
          cam.onchange = () => {
            if (active) setCameraPerm(cam.state);
          };
        }
      } catch {
        // Ignore unsupported camera permission observer
      }

      try {
        const mic = await navigator.permissions.query({ name: "microphone" as PermissionName });
        if (active) {
          micPermStatus = mic;
          mic.onchange = () => {
            if (active) setMicPerm(mic.state);
          };
        }
      } catch {
        // Ignore unsupported microphone permission observer
      }
    };

    void syncAndSubscribe();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void recheckSensorPermissions();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      if (camPermStatus) camPermStatus.onchange = null;
      if (micPermStatus) micPermStatus.onchange = null;
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [recheckSensorPermissions]);

  const handleRequestSensorAccess = useCallback(async () => {
    setRequestingSensors(true);

    try {
      if (isCapacitorAndroid()) {
        const nativeRes = await requestNativeMediaPermissions();
        if (nativeRes) {
          setCameraPerm(nativeRes.cameraGranted ? "granted" : "denied");
          setMicPerm(nativeRes.microphoneGranted ? "granted" : "denied");
          if (!nativeRes.cameraGranted || !nativeRes.microphoneGranted) {
            return;
          }
        }
      }

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraPerm("denied");
        setMicPerm("denied");
        return;
      }

      let nextCam: SensorPermState = cameraPerm === "granted" ? "granted" : "denied";
      let nextMic: SensorPermState = micPerm === "granted" ? "granted" : "denied";

      if (nextCam !== "granted") {
        try {
          const camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          camStream.getTracks().forEach((track) => track.stop());
          nextCam = "granted";
        } catch {
          nextCam = "denied";
        }
      }

      if (nextMic !== "granted") {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          micStream.getTracks().forEach((track) => track.stop());
          nextMic = "granted";
        } catch {
          nextMic = "denied";
        }
      }

      setCameraPerm(nextCam);
      setMicPerm(nextMic);
    } finally {
      setRequestingSensors(false);
    }
  }, [cameraPerm, micPerm]);

  const handleOpenNativeSettings = useCallback(() => {
    void openNativeAppSystemSettings();
  }, []);

  const handleRecheckClick = useCallback(() => {
    void recheckSensorPermissions();
  }, [recheckSensorPermissions]);

  const cleanupMediaHandles = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore recorder state error on teardown
      }
    }

    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }

    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }

    prevPixelsRef.current = null;
  }, []);

  const stopAllMedia = useCallback(() => {
    cleanupMediaHandles();
    setCameraStarted(false);
    setMicStarted(false);
    setIsHoldingOrbit(false);
  }, [cleanupMediaHandles]);

  useEffect(() => {
    return () => {
      cleanupMediaHandles();
    };
  }, [cleanupMediaHandles]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cleanupMediaHandles();
        onGiveUpAndSleep(stepIndex + 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cleanupMediaHandles, onGiveUpAndSleep, stepIndex]);

  const resetCurrentStepState = useCallback(() => {
    stopAllMedia();
    setAiResult(null);
    setSensorWarning("");
    setElapsedSeconds(0);
    setLiveVolumeLevel(0);
    setOrbitProgress(0);
    setOrbitDone(false);
    setTypedOath("");
    setReasonText("");
    setTypoNotice("");
    midFrameRef.current = undefined;
  }, [stopAllMedia]);

  const submitAiValidation = useCallback(
    async (payload: Omit<AIValidationRequest, "locale">) => {
      setIsValidating(true);
      setSensorWarning("");

      try {
        const envelope = await validateChallengeOnServer({
          ...payload,
          locale,
        });

        if (envelope.success) {
          setAiResult(envelope.data);
        } else {
          setAiResult({
            passed: false,
            confidence: 0,
            feedback: envelope.message,
            providerUsed: envelope.code,
            rotatedCount: 0,
            traces: [],
          });
        }
      } catch {
        setAiResult({
          passed: false,
          confidence: 0,
          feedback: t.challenges.retryBtn,
          providerUsed: "network-error",
          rotatedCount: 0,
          traces: [],
        });
      } finally {
        setIsValidating(false);
      }
    },
    [locale, t],
  );

  const targetOath = t.challenges.items.typing_oath.oathText;
  const oathMatched = useMemo(() => (!currentSpec.requiresExactOath ? true : typedOath === targetOath), [currentSpec.requiresExactOath, targetOath, typedOath]);
  const isCjkLocale = useMemo(() => locale === "zh" || locale === "ja", [locale]);
  const minRequiredWords = useMemo(() => (currentSpec.requiresExactOath ? 12 : 8), [currentSpec.requiresExactOath]);
  const minRequiredChars = useMemo(() => (isCjkLocale ? 16 : 24), [isCjkLocale]);

  // prettier-ignore
  const reasonWords = useMemo(() => reasonText.trim().split(/\s+/).filter((w) => w.length >= 2), [reasonText]);
  const reasonReady = useMemo(
    () => (isCjkLocale ? reasonText.trim().length >= minRequiredChars : reasonWords.length >= minRequiredWords && reasonText.trim().length >= minRequiredChars),
    [isCjkLocale, minRequiredChars, minRequiredWords, reasonText, reasonWords.length],
  );

  const handleOathInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;

      if (targetOath.startsWith(val)) {
        setTypedOath(val);
        setTypoNotice("");
      } else {
        setTypedOath("");
        setTypoNotice(t.challenges.items.typing_oath.typoReset);
      }
    },
    [t, targetOath],
  );

  const handleReasonInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setReasonText(e.target.value);
  }, []);

  const handleBlockPaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      e.preventDefault();
      setTypoNotice(t.challenges.items.typing_oath.pasteBlocked);
    },
    [t],
  );

  const handleValidateTyping = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      void submitAiValidation({
        challengeType: currentChallenge.id,
        targetPrompt: currentCopy.targetPrompt,
        userText: reasonText,
        sensorMetrics: {
          durationCompleted: 1,
          exactOathMatched: oathMatched,
        },
      });
    },
    [currentChallenge.id, currentCopy.targetPrompt, oathMatched, reasonText, submitAiValidation],
  );

  const startCameraChallenge = useCallback(
    async (mode: "pose" | "sway" | "object") => {
      stopAllMedia();
      setAiResult(null);
      setSensorWarning("");

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode === "object" ? { ideal: "environment" } : "user",
            width: { ideal: 320 },
            height: { ideal: 240 },
          },
          audio: false,
        });

        streamRef.current = stream;
        setCameraStarted(true);

        window.setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => undefined);
          }
        }, 60);

        if (mode === "object") return;
        const targetSec = currentChallenge.durationSeconds;
        let accumulatedMs = 0;
        let validTicks = 0;
        let totalTicks = 0;

        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = 48;
        sampleCanvas.height = 36;
        const sampleCtx = sampleCanvas.getContext("2d");

        intervalRef.current = window.setInterval(() => {
          const video = videoRef.current;
          if (!video || !sampleCtx || video.readyState < 2) return;

          sampleCtx.drawImage(video, 0, 0, 48, 36);
          const frame = sampleCtx.getImageData(0, 0, 48, 36).data;

          let lumaSum = 0;
          let diffSum = 0;
          const prev = prevPixelsRef.current;
          const pixelCount = 48 * 36;

          for (let i = 0; i < frame.length; i += 4) {
            const luma = 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2];
            lumaSum += luma;

            if (prev) {
              const prevLuma = 0.299 * prev[i] + 0.587 * prev[i + 1] + 0.114 * prev[i + 2];
              if (Math.abs(luma - prevLuma) > 22) diffSum += 1;
            }
          }

          prevPixelsRef.current = new Uint8ClampedArray(frame);
          const avgLuma = lumaSum / pixelCount;
          const motionRatio = prev ? diffSum / pixelCount : 0.05;
          totalTicks += 1;

          if (avgLuma < 12) {
            setSensorWarning(t.challenges.items.camera_pose.darkWarn);
            return;
          }

          if (mode === "pose") {
            if (motionRatio > 0.22) {
              setSensorWarning(t.challenges.items.camera_pose.motionWarn);
              return;
            }

            setSensorWarning("");
            validTicks += 1;
            accumulatedMs += 250;
          } else {
            if (motionRatio < 0.025) {
              setSensorWarning(t.challenges.items.camera_sway.stillWarn);
              return;
            }

            setSensorWarning("");
            validTicks += 1;
            accumulatedMs += 250;

            if (!midFrameRef.current && accumulatedMs >= (targetSec * 1000) / 2) {
              midFrameRef.current = captureVideoSnapshot(videoRef.current);
            }
          }

          const secDone = Math.min(targetSec, Math.floor(accumulatedMs / 1000));
          setElapsedSeconds(secDone);

          if (accumulatedMs >= targetSec * 1000) {
            const snapshot = captureVideoSnapshot(videoRef.current);
            const ratio = totalTicks > 0 ? validTicks / totalTicks : 0.85;
            stopAllMedia();

            if (mode === "pose") {
              void submitAiValidation({
                challengeType: currentChallenge.id,
                targetPrompt: currentCopy.targetPrompt,
                imageBase64: snapshot,
                sensorMetrics: {
                  durationCompleted: targetSec,
                  stabilityScore: Number(ratio.toFixed(2)),
                },
              });
            } else {
              void submitAiValidation({
                challengeType: currentChallenge.id,
                targetPrompt: currentCopy.targetPrompt,
                imageBase64: snapshot,
                secondaryImageBase64: midFrameRef.current,
                sensorMetrics: {
                  durationCompleted: targetSec,
                  motionScore: Number(ratio.toFixed(2)),
                },
              });
            }
          }
        }, 250);
      } catch {
        setCameraPerm("denied");
        setSensorWarning(t.challenges.cameraDenied);
      }
    },
    [currentChallenge.durationSeconds, currentChallenge.id, currentCopy.targetPrompt, stopAllMedia, submitAiValidation, t],
  );

  const startMicHummingChallenge = useCallback(async () => {
    stopAllMedia();
    setAiResult(null);
    setSensorWarning("");
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });

      streamRef.current = stream;
      setMicStarted(true);

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      if (typeof MediaRecorder !== "undefined") {
        try {
          const rec = new MediaRecorder(stream);
          rec.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              audioChunksRef.current.push(ev.data);
            }
          };

          rec.start(1000);
          recorderRef.current = rec;
        } catch {
          // Audio metrics fallback still runs if MediaRecorder fails
        }
      }

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const targetSec = currentChallenge.durationSeconds;
      let accumulatedMs = 0;
      let steadyTicks = 0;
      let totalTicks = 0;

      intervalRef.current = window.setInterval(() => {
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;

        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128;
          sumSq += norm * norm;
        }

        const rms = Math.sqrt(sumSq / dataArray.length);
        const scaledLevel = Math.min(100, Math.round(rms * 320));
        setLiveVolumeLevel(scaledLevel);
        totalTicks += 1;

        if (scaledLevel < 6) {
          setSensorWarning(t.challenges.items.mic_humming.quietWarn);
          return;
        }

        if (scaledLevel > 78) {
          setSensorWarning(t.challenges.items.mic_humming.loudWarn);
          return;
        }

        setSensorWarning("");
        steadyTicks += 1;
        accumulatedMs += 200;
        const secDone = Math.min(targetSec, Math.floor(accumulatedMs / 1000));
        setElapsedSeconds(secDone);

        if (accumulatedMs >= targetSec * 1000) {
          const ratio = totalTicks > 0 ? steadyTicks / totalTicks : 0.8;
          const chunks = [...audioChunksRef.current].slice(-3);
          const mime = recorderRef.current?.mimeType || "audio/webm";
          stopAllMedia();

          void (async () => {
            let audioB64: string | undefined;

            if (chunks.length > 0) {
              try {
                const clip = new Blob(chunks, { type: mime });
                if (clip.size < 220_000) {
                  audioB64 = await encodeBlobBase64(clip);
                }
              } catch {
                audioB64 = undefined;
              }
            }

            await submitAiValidation({
              challengeType: currentChallenge.id,
              targetPrompt: currentCopy.targetPrompt,
              audioBase64: audioB64,
              audioMimeType: mime,
              sensorMetrics: {
                durationCompleted: targetSec,
                steadyRatio: Number(ratio.toFixed(2)),
              },
            });
          })();
        }
      }, 200);
    } catch {
      setMicPerm("denied");
      setSensorWarning(t.challenges.micDenied);
    }
  }, [currentChallenge.durationSeconds, currentChallenge.id, currentCopy.targetPrompt, stopAllMedia, submitAiValidation, t]);

  useEffect(() => {
    if (!isHoldingOrbit || orbitDone) return;
    const targetSec = currentChallenge.durationSeconds;
    const stepPercent = 100 / (targetSec * 10);

    const timer = window.setInterval(() => {
      setOrbitProgress((prev) => {
        const next = prev + stepPercent;

        if (next >= 100) {
          window.clearInterval(timer);
          setIsHoldingOrbit(false);
          setOrbitDone(true);
          setSensorWarning("");
          return 100;
        }

        return next;
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [isHoldingOrbit, orbitDone, currentChallenge.durationSeconds]);

  const handleHoldPointerDown = useCallback(() => {
    setSensorWarning("");
    setIsHoldingOrbit(true);
  }, []);

  const handleReleaseOrbitEarly = useCallback(() => {
    if (!orbitDone && isHoldingOrbit) {
      setIsHoldingOrbit(false);
      setOrbitProgress(0);
      setSensorWarning(t.challenges.items.orbit_object.releasedWarn);
    }
  }, [isHoldingOrbit, orbitDone, t]);

  const handleCaptureObjectPhoto = useCallback(() => {
    const snap = captureVideoSnapshot(videoRef.current);

    stopAllMedia();
    void submitAiValidation({
      challengeType: currentChallenge.id,
      targetPrompt: currentCopy.targetPrompt,
      imageBase64: snap,
      sensorMetrics: {
        durationCompleted: currentChallenge.durationSeconds,
      },
    });
  }, [currentChallenge.durationSeconds, currentChallenge.id, currentCopy.targetPrompt, stopAllMedia, submitAiValidation]);

  const handleStartPoseCamera = useCallback(() => {
    void startCameraChallenge("pose");
  }, [startCameraChallenge]);

  const handleStartObjectCamera = useCallback(() => {
    void startCameraChallenge("object");
  }, [startCameraChallenge]);

  const handleStartSwayCamera = useCallback(() => {
    void startCameraChallenge("sway");
  }, [startCameraChallenge]);

  const handleStartMicClick = useCallback(() => {
    void startMicHummingChallenge();
  }, [startMicHummingChallenge]);

  const handleAdvanceStep = useCallback(() => {
    if (stepIndex + 1 < sequence.length) {
      resetCurrentStepState();
      setStepIndex((prev) => prev + 1);
    } else {
      stopAllMedia();
      onCompletedAllChallenges(sequence.length);
    }
  }, [onCompletedAllChallenges, resetCurrentStepState, sequence.length, stepIndex, stopAllMedia]);

  const handleCancelToSleep = useCallback(() => {
    stopAllMedia();
    onGiveUpAndSleep(stepIndex + 1);
  }, [onGiveUpAndSleep, stepIndex, stopAllMedia]);

  const appSuffix = useMemo(() => (targetApp ? `: ${SOCIAL_APP_NAMES[targetApp]}` : ""), [targetApp]);
  const modalTitleLabel = useMemo(() => `${format(t.challenges.title, { total: sequence.length })}${appSuffix}`, [appSuffix, format, sequence.length, t]);

  const stepOfLabel = useMemo(
    () =>
      format(t.challenges.stepOf, {
        current: stepIndex + 1,
        total: sequence.length,
      }),
    [format, sequence.length, stepIndex, t],
  );

  const advanceButtonLabel = useMemo(
    () =>
      stepIndex + 1 < sequence.length
        ? t.challenges.nextBtn
        : format(t.challenges.unlockNowBtn, {
            minutes: unlockGrantMinutes,
          }),
    [format, sequence.length, stepIndex, t, unlockGrantMinutes],
  );

  const sensorsReady = useMemo(() => cameraPerm === "granted" && micPerm === "granted", [cameraPerm, micPerm]);
  const hasDeniedSensor = useMemo(() => cameraPerm === "denied" || micPerm === "denied", [cameraPerm, micPerm]);

  const sensorRows = useMemo(
    () => [
      {
        key: "camera" as const,
        icon: "camera" as const,
        title: t.onboarding.cameraTitle,
        desc: t.onboarding.cameraDesc,
        state: cameraPerm,
      },
      {
        key: "mic" as const,
        icon: "mic" as const,
        title: t.onboarding.micTitle,
        desc: t.onboarding.micDesc,
        state: micPerm,
      },
    ],
    [cameraPerm, micPerm, t],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${baseId}-modal-title`}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-backdrop p-4 sm:items-center backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-md rounded-xl border border-subtle bg-elevated p-4 shadow-modal space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id={`${baseId}-modal-title`} className="text-lg font-semibold tracking-[-0.02em] text-primary">
            {modalTitleLabel}
          </h2>
          <span className="shrink-0 font-mono text-xs font-medium text-warning">{stepOfLabel}</span>
        </div>

        <div className="flex gap-1.5">
          {sequence.map((ch, idx) => {
            const done = sensorsReady && (idx < stepIndex || (idx === stepIndex && aiResult?.passed));
            const active = sensorsReady && idx === stepIndex;
            return <div key={ch.code} className={`h-1.5 flex-1 rounded-full transition-colors duration-150 ${done ? "bg-success" : active ? "bg-accent" : "bg-subtle"}`} />;
          })}
        </div>

        {!sensorsReady ? (
          <div data-testid="sensor-permission-gate" className="rounded-lg border border-warning/50 bg-canvas p-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning">
                <SystemVectorIcon name="lock" className="h-4.5 w-4.5" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-primary">{t.challenges.sensorGateTitle}</h3>
                <p className="text-xs leading-relaxed text-secondary">{t.challenges.sensorGateDesc}</p>
              </div>
            </div>

            <ul className="divide-y divide-subtle overflow-hidden rounded-lg border border-subtle bg-card">
              {sensorRows.map((row) => (
                <li key={row.key} className="flex items-center justify-between gap-2.5 p-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-canvas text-accent">
                      <SystemVectorIcon name={row.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-primary">{row.title}</p>
                      <p className="truncate text-xs text-secondary">{row.desc}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-1 text-xs font-medium ${
                      row.state === "granted"
                        ? "border-success/50 bg-success/15 text-success"
                        : row.state === "denied"
                          ? "border-danger bg-danger/15 text-danger"
                          : "border-warning/50 bg-warning/15 text-warning"
                    }`}
                  >
                    {row.state === "granted" ? t.onboarding.statusGranted : row.state === "denied" ? t.onboarding.statusDenied : t.onboarding.statusPrompt}
                  </span>
                </li>
              ))}
            </ul>

            {hasDeniedSensor && (
              <div role="alert" className="flex items-start gap-2 rounded-md border border-danger bg-danger/10 p-2.5 text-xs leading-relaxed text-danger">
                <SystemVectorIcon name="alert-triangle" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{t.challenges.blockedBrowserHint}</span>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                disabled={requestingSensors}
                onClick={() => void handleRequestSensorAccess()}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover disabled:opacity-50"
              >
                <SystemVectorIcon name="camera" className="h-4 w-4" />
                <span>{requestingSensors ? t.onboarding.requestingBtn : t.challenges.requestSensorsBtn}</span>
              </button>

              {hasDeniedSensor && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={handleRecheckClick} className="min-h-9 flex-1 rounded-md border border-control bg-card px-3 text-xs font-medium text-primary hover:border-primary">
                    {t.challenges.recheckPermBtn}
                  </button>
                  {nativeAndroid && (
                    <button
                      type="button"
                      onClick={handleOpenNativeSettings}
                      className="min-h-9 flex-1 rounded-md border border-accent bg-brand/20 px-3 text-xs font-medium text-primary hover:bg-brand/30"
                    >
                      {t.challenges.openSettingsBtn}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-subtle bg-canvas p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-secondary">{currentChallenge.code}</span>
              {currentChallenge.durationSeconds > 0 && (
                <span className="rounded-sm bg-chip px-2 py-0.5 font-mono text-xs tabular-nums text-primary">
                  {elapsedSeconds}s / {currentChallenge.durationSeconds}s
                </span>
              )}
            </div>

            {currentChallenge.mode === "typing" && (
              <form onSubmit={handleValidateTyping} className="space-y-3">
                <h3 className="text-sm font-semibold text-primary">{currentCopy.title}</h3>
                <p className="text-xs leading-relaxed text-secondary">{currentCopy.instruction}</p>

                {currentSpec.requiresExactOath && (
                  <>
                    <p className="select-none rounded-md border border-subtle bg-card p-3 text-xs leading-relaxed">
                      <span className="text-success">{targetOath.slice(0, typedOath.length)}</span>
                      <span className="text-secondary">{targetOath.slice(typedOath.length)}</span>
                    </p>

                    <div>
                      <label htmlFor={`${baseId}-oath`} className="block text-xs font-medium text-secondary">
                        {t.challenges.items.typing_oath.oathLabel}
                      </label>
                      <input
                        id={`${baseId}-oath`}
                        type="text"
                        value={typedOath}
                        onChange={handleOathInputChange}
                        onPaste={handleBlockPaste}
                        disabled={isValidating || Boolean(aiResult?.passed)}
                        placeholder={t.challenges.items.typing_oath.oathPlaceholder}
                        className="mt-1 h-9 w-full rounded-md border border-control bg-card px-2.5 py-1 text-sm text-primary placeholder-secondary"
                      />
                      {typoNotice && (
                        <p role="alert" className="mt-1 text-xs text-danger">
                          {typoNotice}
                        </p>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor={`${baseId}-reason`} className="text-xs font-medium text-secondary">
                      {currentSpec.requiresExactOath ? t.challenges.items.typing_oath.reasonLabel : currentCopy.title}
                    </label>
                    <span className={`font-mono text-xs ${reasonReady ? "text-success" : "text-secondary"}`}>
                      {isCjkLocale ? `${reasonText.trim().length}/${minRequiredChars}` : `${reasonWords.length}/${minRequiredWords}`}
                    </span>
                  </div>
                  <textarea
                    id={`${baseId}-reason`}
                    rows={3}
                    maxLength={600}
                    value={reasonText}
                    onChange={handleReasonInputChange}
                    onPaste={handleBlockPaste}
                    disabled={!oathMatched || isValidating || Boolean(aiResult?.passed)}
                    placeholder={currentSpec.requiresExactOath ? t.challenges.items.typing_oath.reasonPlaceholder : currentCopy.instruction}
                    className="mt-1 w-full rounded-md border border-control bg-card px-2.5 py-1.5 text-sm text-primary placeholder-secondary disabled:opacity-50"
                  />
                </div>

                {!aiResult?.passed && (
                  <button
                    type="submit"
                    disabled={!oathMatched || !reasonReady || isValidating}
                    className="min-h-10 w-full rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover disabled:opacity-45"
                  >
                    {t.challenges.items.typing_oath.submitBtn}
                  </button>
                )}
              </form>
            )}

            {currentChallenge.mode === "pose" && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary">{currentCopy.title}</h3>
                <p className="rounded-md border border-brand bg-brand/15 p-3 text-xs font-medium text-primary">{currentCopy.instruction}</p>

                {cameraStarted && (
                  <div className="relative aspect-4/3 overflow-hidden rounded-lg border border-subtle bg-media">
                    <video ref={videoRef} width={320} height={240} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
                  </div>
                )}

                {!cameraStarted && !aiResult?.passed && !isValidating && (
                  <button
                    type="button"
                    onClick={handleStartPoseCamera}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover"
                  >
                    <SystemVectorIcon name="camera" className="h-4 w-4" />
                    <span>{t.challenges.items.camera_pose.startBtn}</span>
                  </button>
                )}

                {cameraStarted && !sensorWarning && <p className="text-center text-xs text-success">{t.challenges.items.camera_pose.steadyHint}</p>}
              </div>
            )}

            {currentChallenge.mode === "mic" && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary">{currentCopy.title}</h3>
                <p className="rounded-md border border-brand bg-brand/15 p-3 text-xs font-medium text-primary">{currentCopy.instruction}</p>

                {micStarted && (
                  <div className="space-y-2 rounded-md border border-subtle bg-card p-3">
                    <div className="flex justify-between font-mono text-xs text-secondary">
                      <span>0%</span>
                      <span className="text-success">{t.challenges.items.mic_humming.bandLabel}</span>
                      <span>100%</span>
                    </div>

                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-canvas">
                      <div className="absolute bottom-0 top-0 border-x border-success/50 bg-success/15" style={{ left: "6%", width: "72%" }} />
                      <div className={`h-full transition-all duration-75 ${liveVolumeLevel >= 6 && liveVolumeLevel <= 78 ? "bg-success" : "bg-warning"}`} style={{ width: `${liveVolumeLevel}%` }} />
                    </div>
                    {!sensorWarning && <p className="text-center text-xs text-success">{t.challenges.items.mic_humming.steadyOk}</p>}
                  </div>
                )}

                {!micStarted && !aiResult?.passed && !isValidating && (
                  <button
                    type="button"
                    onClick={handleStartMicClick}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover"
                  >
                    <SystemVectorIcon name="mic" className="h-4 w-4" />
                    <span>{t.challenges.items.mic_humming.startBtn}</span>
                  </button>
                )}
              </div>
            )}

            {currentChallenge.mode === "object" && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary">{currentCopy.title}</h3>

                {!orbitDone ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-secondary">{t.challenges.items.orbit_object.holdHint}</p>
                      <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-primary">{Math.round(orbitProgress)}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-card">
                      <div className="h-full bg-brand transition-all duration-100" style={{ width: `${orbitProgress}%` }} />
                    </div>

                    <button
                      type="button"
                      onPointerDown={handleHoldPointerDown}
                      onPointerUp={handleReleaseOrbitEarly}
                      onPointerLeave={handleReleaseOrbitEarly}
                      onPointerCancel={handleReleaseOrbitEarly}
                      className={`h-11 w-full select-none rounded-lg border font-mono text-xs font-semibold transition-colors duration-100 ${
                        isHoldingOrbit ? "border-accent bg-brand/25 text-primary" : "border-control bg-card text-primary"
                      }`}
                    >
                      {t.challenges.items.orbit_object.holdBtn}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs text-secondary">{t.challenges.items.orbit_object.photoHint}</p>
                    <p className="rounded-md border border-brand bg-brand/15 p-3 text-xs font-medium text-primary">{currentCopy.instruction}</p>

                    {!cameraStarted && !aiResult?.passed && !isValidating && (
                      <button
                        type="button"
                        onClick={handleStartObjectCamera}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover"
                      >
                        <SystemVectorIcon name="camera" className="h-4 w-4" />
                        <span>{t.challenges.items.orbit_object.startCamBtn}</span>
                      </button>
                    )}

                    {cameraStarted && (
                      <div className="space-y-2">
                        <div className="aspect-4/3 overflow-hidden rounded-lg border border-subtle bg-media">
                          <video ref={videoRef} width={320} height={240} playsInline muted className="h-full w-full object-cover" />
                        </div>
                        <button type="button" onClick={handleCaptureObjectPhoto} className="min-h-10 w-full rounded-md bg-success px-4 text-sm font-semibold text-inverse">
                          {t.challenges.items.orbit_object.snapBtn}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {currentChallenge.mode === "sway" && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary">{currentCopy.title}</h3>
                <p className="rounded-md border border-brand bg-brand/15 p-3 text-xs font-medium text-primary">{currentCopy.instruction}</p>

                {cameraStarted && (
                  <div className="relative aspect-4/3 overflow-hidden rounded-lg border border-subtle bg-media">
                    <video ref={videoRef} width={320} height={240} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
                  </div>
                )}

                {!cameraStarted && !aiResult?.passed && !isValidating && (
                  <button
                    type="button"
                    onClick={handleStartSwayCamera}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand-hover"
                  >
                    <SystemVectorIcon name="camera" className="h-4 w-4" />
                    <span>{t.challenges.items.camera_sway.startBtn}</span>
                  </button>
                )}

                {cameraStarted && !sensorWarning && <p className="text-center text-xs text-success">{t.challenges.items.camera_sway.moveHint}</p>}
              </div>
            )}

            {sensorWarning && (
              <div role="alert" className="flex items-start gap-2 rounded-md border border-warning bg-warning/10 p-2.5 text-xs text-warning">
                <SystemVectorIcon name="alert-triangle" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{sensorWarning}</span>
              </div>
            )}

            {isValidating && (
              <p role="status" className="rounded-md border border-brand bg-brand/15 p-3 text-xs font-medium text-primary">
                {t.challenges.validating}
              </p>
            )}

            {aiResult && !isValidating && (
              <div role={aiResult.passed ? "status" : "alert"} className={`rounded-lg border p-3 space-y-2.5 ${aiResult.passed ? "border-success bg-success/10" : "border-danger bg-danger/10"}`}>
                <p className={`flex items-center gap-1.5 text-xs font-semibold ${aiResult.passed ? "text-success" : "text-danger"}`}>
                  {aiResult.passed && <SystemVectorIcon name="check" className="h-3.5 w-3.5" />}
                  <span>{aiResult.feedback}</span>
                </p>

                {aiResult.passed ? (
                  <button type="button" onClick={handleAdvanceStep} className="min-h-10 w-full rounded-md bg-success px-4 text-sm font-semibold text-inverse hover:opacity-95">
                    {advanceButtonLabel}
                  </button>
                ) : (
                  <button type="button" onClick={resetCurrentStepState} className="min-h-10 w-full rounded-md border border-danger bg-card px-4 text-xs font-medium text-primary hover:bg-chip">
                    {t.challenges.retryBtn}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleCancelToSleep}
          className="min-h-10 w-full rounded-md border border-success bg-success/15 px-4 text-sm font-semibold text-success transition-colors duration-100 hover:bg-success/25"
        >
          {t.challenges.cancelToSleepBtn}
        </button>
      </div>
    </div>
  );
});
