"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { getActiveChallengeSequence } from "@/lib/storage";
import type { AIValidationRequest, AIValidationResponse, ChallengeDefinition, SocialAppId } from "@/lib/types";
import { AlertTriangleIcon, CameraIcon, CheckIcon, MicIcon, SOCIAL_APP_NAMES } from "./icons";

interface ChallengeGateModalProps {
  bolosCount: number;
  unlockGrantMinutes: number;
  targetApp: SocialAppId | null;
  onGiveUpAndSleep: (stepReached: number) => void;
  onCompletedAllChallenges: (totalCompleted: number) => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed encoding blob"));
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function ChallengeGateModal({ bolosCount, unlockGrantMinutes, targetApp, onGiveUpAndSleep, onCompletedAllChallenges }: ChallengeGateModalProps) {
  const { locale, t, format } = useI18n();
  const baseId = useId();
  const sequence: ChallengeDefinition[] = getActiveChallengeSequence(bolosCount);
  const [stepIndex, setStepIndex] = useState<number>(0);

  const currentChallenge = sequence[stepIndex] ?? sequence[0];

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
  const [poseVariantIdx] = useState<number>(() => bolosCount % 3);
  const [objectVariantIdx] = useState<number>(() => (bolosCount + 1) % 3);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [micStarted, setMicStarted] = useState<boolean>(false);
  const [liveVolumeLevel, setLiveVolumeLevel] = useState<number>(0);

  const [orbitProgress, setOrbitProgress] = useState<number>(0);
  const [orbitDone, setOrbitDone] = useState<boolean>(false);
  const [isHoldingOrbit, setIsHoldingOrbit] = useState<boolean>(false);

  const cleanupMediaHandles = () => {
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
  };

  const stopAllMedia = () => {
    cleanupMediaHandles();
    setCameraStarted(false);
    setMicStarted(false);
    setIsHoldingOrbit(false);
  };

  useEffect(() => {
    return () => {
      cleanupMediaHandles();
    };
  }, []);

  // Pressing Escape cancels the unlock attempt and keeps Sleep Mode locked.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cleanupMediaHandles();
        onGiveUpAndSleep(stepIndex + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onGiveUpAndSleep, stepIndex]);

  const resetCurrentStepState = () => {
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
  };

  const submitAiValidation = async (payload: Omit<AIValidationRequest, "locale">) => {
    setIsValidating(true);
    setSensorWarning("");
    try {
      const res = await fetch("/api/ai/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          locale,
        } satisfies AIValidationRequest),
      });
      const data = (await res.json()) as AIValidationResponse;
      setAiResult(data);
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
  };

  const targetOath = t.challenges.items.typing_oath.oathText;
  const oathMatched = typedOath === targetOath;
  const isCjkLocale = locale === "zh" || locale === "ja";
  const reasonWords = reasonText
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  const reasonReady = isCjkLocale ? reasonText.trim().length >= 24 : reasonWords.length >= 12 && reasonText.trim().length >= 24;

  const handleOathChange = (val: string) => {
    if (targetOath.startsWith(val)) {
      setTypedOath(val);
      setTypoNotice("");
    } else {
      setTypedOath("");
      setTypoNotice(t.challenges.items.typing_oath.typoReset);
    }
  };

  const handleValidateTyping = (e: React.FormEvent) => {
    e.preventDefault();
    void submitAiValidation({
      challengeType: "typing_oath",
      userText: reasonText,
      sensorMetrics: {
        durationCompleted: 1,
        exactOathMatched: oathMatched,
      },
    });
  };

  const captureVideoSnapshot = (): string | undefined => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return undefined;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  };

  const startCameraChallenge = async (mode: "pose" | "sway" | "object") => {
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
            midFrameRef.current = captureVideoSnapshot();
          }
        }

        const secDone = Math.min(targetSec, Math.floor(accumulatedMs / 1000));
        setElapsedSeconds(secDone);

        if (accumulatedMs >= targetSec * 1000) {
          const snapshot = captureVideoSnapshot();
          const ratio = totalTicks > 0 ? validTicks / totalTicks : 0.85;
          stopAllMedia();

          if (mode === "pose") {
            void submitAiValidation({
              challengeType: "camera_pose",
              targetPrompt: t.challenges.items.camera_pose.poses[poseVariantIdx],
              imageBase64: snapshot,
              sensorMetrics: {
                durationCompleted: targetSec,
                stabilityScore: Number(ratio.toFixed(2)),
              },
            });
          } else {
            void submitAiValidation({
              challengeType: "camera_sway",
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
      setSensorWarning(t.challenges.cameraDenied);
    }
  };

  const startMicHummingChallenge = async () => {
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
                  audioB64 = await blobToBase64(clip);
                }
              } catch {
                audioB64 = undefined;
              }
            }
            await submitAiValidation({
              challengeType: "mic_humming",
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
      setSensorWarning(t.challenges.micDenied);
    }
  };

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

  const handleReleaseOrbitEarly = () => {
    if (!orbitDone && isHoldingOrbit) {
      setIsHoldingOrbit(false);
      setOrbitProgress(0);
      setSensorWarning(t.challenges.items.orbit_object.releasedWarn);
    }
  };

  const handleCaptureObjectPhoto = () => {
    const snap = captureVideoSnapshot();
    const targetObj = t.challenges.items.orbit_object.objects[objectVariantIdx];
    stopAllMedia();
    void submitAiValidation({
      challengeType: "orbit_object",
      targetPrompt: targetObj,
      imageBase64: snap,
      sensorMetrics: {
        durationCompleted: currentChallenge.durationSeconds,
      },
    });
  };

  const handleAdvanceStep = () => {
    if (stepIndex + 1 < sequence.length) {
      resetCurrentStepState();
      setStepIndex((prev) => prev + 1);
    } else {
      stopAllMedia();
      onCompletedAllChallenges(sequence.length);
    }
  };

  const appSuffix = targetApp ? `: ${SOCIAL_APP_NAMES[targetApp]}` : "";

  return (
    <div role="dialog" aria-modal="true" aria-labelledby={`${baseId}-modal-title`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-[#2C2C3A] bg-[#1F1F2E] p-4 shadow-[0_24px_48px_rgba(0,0,0,0.45)] space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id={`${baseId}-modal-title`} className="text-lg font-semibold tracking-[-0.02em] text-[#F1F1F4]">
            {format(t.challenges.title, { total: sequence.length })}
            {appSuffix}
          </h2>
          <span className="shrink-0 font-mono text-xs font-medium text-[#F0C000]">
            {format(t.challenges.stepOf, {
              current: stepIndex + 1,
              total: sequence.length,
            })}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {sequence.map((ch, idx) => {
            const done = idx < stepIndex || (idx === stepIndex && aiResult?.passed);
            const active = idx === stepIndex;
            return <div key={ch.code} className={`h-1.5 rounded-full transition-colors duration-150 ${done ? "bg-[#3DD68C]" : active ? "bg-[#8A94F0]" : "bg-[#2C2C3A]"}`} />;
          })}
        </div>

        <div className="rounded-lg border border-[#2C2C3A] bg-[#101014] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-[#9CA1AB]">{currentChallenge.code}</span>
            {currentChallenge.durationSeconds > 0 && (
              <span className="rounded-sm bg-[#252536] px-2 py-0.5 font-mono text-xs text-[#F1F1F4]">
                {elapsedSeconds}s / {currentChallenge.durationSeconds}s
              </span>
            )}
          </div>

          {currentChallenge.id === "typing_oath" && (
            <form onSubmit={handleValidateTyping} className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F1F1F4]">{t.challenges.items.typing_oath.title}</h3>

              <p className="rounded-md border border-[#2C2C3A] bg-[#1B1B25] p-3 text-xs leading-relaxed select-none">
                <span className="text-[#3DD68C]">{targetOath.slice(0, typedOath.length)}</span>
                <span className="text-[#9CA1AB]">{targetOath.slice(typedOath.length)}</span>
              </p>

              <div>
                <label htmlFor={`${baseId}-oath`} className="block text-xs font-medium text-[#9CA1AB]">
                  {t.challenges.items.typing_oath.oathLabel}
                </label>
                <input
                  id={`${baseId}-oath`}
                  type="text"
                  value={typedOath}
                  onChange={(e) => handleOathChange(e.target.value)}
                  onPaste={(e) => {
                    e.preventDefault();
                    setTypoNotice(t.challenges.items.typing_oath.pasteBlocked);
                  }}
                  disabled={isValidating || Boolean(aiResult?.passed)}
                  placeholder={t.challenges.items.typing_oath.oathPlaceholder}
                  className="mt-1 min-h-11 w-full rounded-md border border-[#626675] bg-[#1B1B25] px-3 text-sm text-[#F1F1F4] placeholder-[#9CA1AB]"
                />
                {typoNotice && (
                  <p role="alert" className="mt-1 text-xs text-[#FF6E6E]">
                    {typoNotice}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor={`${baseId}-reason`} className="text-xs font-medium text-[#9CA1AB]">
                    {t.challenges.items.typing_oath.reasonLabel}
                  </label>
                  <span className={`font-mono text-xs ${reasonReady ? "text-[#3DD68C]" : "text-[#9CA1AB]"}`}>{isCjkLocale ? `${reasonText.trim().length}/24` : `${reasonWords.length}/12`}</span>
                </div>

                <textarea
                  id={`${baseId}-reason`}
                  rows={2}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  onPaste={(e) => {
                    e.preventDefault();
                    setTypoNotice(t.challenges.items.typing_oath.pasteBlocked);
                  }}
                  disabled={!oathMatched || isValidating || Boolean(aiResult?.passed)}
                  placeholder={t.challenges.items.typing_oath.reasonPlaceholder}
                  className="mt-1 w-full rounded-md border border-[#626675] bg-[#1B1B25] p-3 text-sm text-[#F1F1F4] placeholder-[#9CA1AB] disabled:opacity-50"
                />
              </div>

              {!aiResult?.passed && (
                <button
                  type="submit"
                  disabled={!oathMatched || !reasonReady || isValidating}
                  className="min-h-11 w-full rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white hover:bg-[#4E5BBF] disabled:opacity-45"
                >
                  {t.challenges.items.typing_oath.submitBtn}
                </button>
              )}
            </form>
          )}

          {currentChallenge.id === "camera_pose" && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F1F1F4]">{t.challenges.items.camera_pose.title}</h3>

              <p className="rounded-md border border-[#5E6AD2] bg-[#5E6AD2]/15 p-3 text-xs font-medium text-[#F1F1F4]">{t.challenges.items.camera_pose.poses[poseVariantIdx]}</p>

              {cameraStarted && (
                <div className="relative aspect-4/3 overflow-hidden rounded-lg border border-[#2C2C3A] bg-black">
                  <video ref={videoRef} width={320} height={240} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
                </div>
              )}

              {!cameraStarted && !aiResult?.passed && !isValidating && (
                <button
                  type="button"
                  onClick={() => void startCameraChallenge("pose")}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white hover:bg-[#4E5BBF]"
                >
                  <CameraIcon className="h-4 w-4" />
                  <span>{t.challenges.items.camera_pose.startBtn}</span>
                </button>
              )}

              {cameraStarted && !sensorWarning && <p className="text-center text-xs text-[#3DD68C]">{t.challenges.items.camera_pose.steadyHint}</p>}
            </div>
          )}

          {currentChallenge.id === "mic_humming" && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F1F1F4]">{t.challenges.items.mic_humming.title}</h3>

              {micStarted && (
                <div className="space-y-2 rounded-md border border-[#2C2C3A] bg-[#1B1B25] p-3">
                  <div className="flex justify-between font-mono text-xs text-[#9CA1AB]">
                    <span>0%</span>
                    <span className="text-[#3DD68C]">{t.challenges.items.mic_humming.bandLabel}</span>
                    <span>100%</span>
                  </div>

                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-[#101014]">
                    <div className="absolute top-0 bottom-0 border-x border-[#3DD68C]/50 bg-[#3DD68C]/15" style={{ left: "6%", width: "72%" }} />
                    <div className={`h-full transition-all duration-75 ${liveVolumeLevel >= 6 && liveVolumeLevel <= 78 ? "bg-[#3DD68C]" : "bg-[#F0C000]"}`} style={{ width: `${liveVolumeLevel}%` }} />
                  </div>
                  {!sensorWarning && <p className="text-center text-xs text-[#3DD68C]">{t.challenges.items.mic_humming.steadyOk}</p>}
                </div>
              )}

              {!micStarted && !aiResult?.passed && !isValidating && (
                <button
                  type="button"
                  onClick={() => void startMicHummingChallenge()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white hover:bg-[#4E5BBF]"
                >
                  <MicIcon className="h-4 w-4" />
                  <span>{t.challenges.items.mic_humming.startBtn}</span>
                </button>
              )}
            </div>
          )}

          {currentChallenge.id === "orbit_object" && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F1F1F4]">{t.challenges.items.orbit_object.title}</h3>

              {!orbitDone ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#9CA1AB]">{t.challenges.items.orbit_object.holdHint}</p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#1B1B25]">
                    <div className="h-full bg-[#5E6AD2] transition-all duration-100" style={{ width: `${orbitProgress}%` }} />
                  </div>

                  <button
                    type="button"
                    onPointerDown={() => {
                      setSensorWarning("");
                      setIsHoldingOrbit(true);
                    }}
                    onPointerUp={handleReleaseOrbitEarly}
                    onPointerLeave={handleReleaseOrbitEarly}
                    onPointerCancel={handleReleaseOrbitEarly}
                    className={`h-12 w-full select-none rounded-lg border font-mono text-xs font-semibold transition-colors duration-100 ${
                      isHoldingOrbit ? "border-[#8A94F0] bg-[#5E6AD2]/25 text-[#F1F1F4]" : "border-[#626675] bg-[#1B1B25] text-[#F1F1F4]"
                    }`}
                  >
                    {format(t.challenges.items.orbit_object.holdBtn, {
                      pct: Math.round(orbitProgress),
                    })}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#9CA1AB]">{t.challenges.items.orbit_object.photoHint}</p>
                  <p className="rounded-md border border-[#5E6AD2] bg-[#5E6AD2]/15 p-3 text-xs font-medium text-[#F1F1F4]">{t.challenges.items.orbit_object.objects[objectVariantIdx]}</p>

                  {!cameraStarted && !aiResult?.passed && !isValidating && (
                    <button
                      type="button"
                      onClick={() => void startCameraChallenge("object")}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white hover:bg-[#4E5BBF]"
                    >
                      <CameraIcon className="h-4 w-4" />
                      <span>{t.challenges.items.orbit_object.startCamBtn}</span>
                    </button>
                  )}

                  {cameraStarted && (
                    <div className="space-y-2">
                      <div className="aspect-4/3 overflow-hidden rounded-lg border border-[#2C2C3A] bg-black">
                        <video ref={videoRef} width={320} height={240} playsInline muted className="h-full w-full object-cover" />
                      </div>
                      <button type="button" onClick={handleCaptureObjectPhoto} className="min-h-11 w-full rounded-md bg-[#3DD68C] px-4 text-sm font-semibold text-[#101014]">
                        {t.challenges.items.orbit_object.snapBtn}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {currentChallenge.id === "camera_sway" && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F1F1F4]">{t.challenges.items.camera_sway.title}</h3>

              {cameraStarted && (
                <div className="relative aspect-4/3 overflow-hidden rounded-lg border border-[#2C2C3A] bg-black">
                  <video ref={videoRef} width={320} height={240} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
                </div>
              )}

              {!cameraStarted && !aiResult?.passed && !isValidating && (
                <button
                  type="button"
                  onClick={() => void startCameraChallenge("sway")}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#5E6AD2] px-4 text-sm font-medium text-white hover:bg-[#4E5BBF]"
                >
                  <CameraIcon className="h-4 w-4" />
                  <span>{t.challenges.items.camera_sway.startBtn}</span>
                </button>
              )}

              {cameraStarted && !sensorWarning && <p className="text-center text-xs text-[#3DD68C]">{t.challenges.items.camera_sway.moveHint}</p>}
            </div>
          )}

          {sensorWarning && (
            <div role="alert" className="flex items-start gap-2 rounded-md border border-[#F0C000] bg-[#F0C000]/10 p-2.5 text-xs text-[#F0C000]">
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{sensorWarning}</span>
            </div>
          )}

          {isValidating && (
            <p role="status" className="rounded-md border border-[#5E6AD2] bg-[#5E6AD2]/15 p-3 text-xs font-medium text-[#F1F1F4]">
              {t.challenges.validating}
            </p>
          )}

          {aiResult && !isValidating && (
            <div
              role={aiResult.passed ? "status" : "alert"}
              className={`rounded-lg border p-3 space-y-2.5 ${aiResult.passed ? "border-[#3DD68C] bg-[#3DD68C]/10" : "border-[#FF6E6E] bg-[#FF6E6E]/10"}`}
            >
              <p className={`flex items-center gap-1.5 text-xs font-semibold ${aiResult.passed ? "text-[#3DD68C]" : "text-[#FF6E6E]"}`}>
                {aiResult.passed && <CheckIcon className="h-3.5 w-3.5" />}
                <span>{aiResult.feedback}</span>
              </p>

              {aiResult.passed ? (
                <button type="button" onClick={handleAdvanceStep} className="min-h-11 w-full rounded-md bg-[#3DD68C] px-4 text-sm font-semibold text-[#101014] hover:opacity-95">
                  {stepIndex + 1 < sequence.length
                    ? t.challenges.nextBtn
                    : format(t.challenges.unlockNowBtn, {
                        minutes: unlockGrantMinutes,
                      })}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetCurrentStepState}
                  className="min-h-11 w-full rounded-md border border-[#FF6E6E] bg-[#1B1B25] px-4 text-xs font-medium text-[#F1F1F4] hover:bg-[#252536]"
                >
                  {t.challenges.retryBtn}
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            stopAllMedia();
            onGiveUpAndSleep(stepIndex + 1);
          }}
          className="min-h-11 w-full rounded-md border border-[#3DD68C] bg-[#3DD68C]/15 px-4 text-sm font-semibold text-[#3DD68C] transition-colors duration-100 hover:bg-[#3DD68C]/25"
        >
          {t.challenges.cancelToSleepBtn}
        </button>
      </div>
    </div>
  );
}
