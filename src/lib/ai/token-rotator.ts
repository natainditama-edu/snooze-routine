import type { AIValidationRequest, AIValidationResponse, Locale, TokenAttemptTrace } from "../types";
import { getChallengeSpec } from "../utils/challenge-catalog";

type ProviderKind = "gemini" | "groq" | "openrouter";

interface TokenEntry {
  key: string;
  slotLabel: string;
  provider: ProviderKind;
}

interface CooldownRecord {
  cooldownUntil: number;
  failures: number;
}

const tokenCooldownMap = new Map<string, CooldownRecord>();
let roundRobinCursor = 0;

const LOCALE_LANGUAGE_NAMES: Record<Locale, string> = {
  id: "Indonesian",
  en: "English",
  zh: "Simplified Chinese",
  es: "Spanish",
  ja: "Japanese",
};

function detectProvider(apiKey: string): ProviderKind {
  if (apiKey.startsWith("gsk_")) return "groq";
  if (apiKey.startsWith("sk-or-")) return "openrouter";
  return "gemini";
}

function splitRawKeys(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\n,;]+/)
    .map((k) => k.trim())
    .filter((k) => k.length >= 16 && !k.startsWith("YOUR_"));
}

export function getServerConfiguredKeys(): string[] {
  const merged = [
    ...splitRawKeys(process.env.AI_FREE_API_KEYS),
    ...splitRawKeys(process.env.GEMINI_API_KEYS),
    ...splitRawKeys(process.env.GEMINI_API_KEY),
    ...splitRawKeys(process.env.GROQ_API_KEYS),
    ...splitRawKeys(process.env.OPENROUTER_API_KEYS),
  ];

  return Array.from(new Set(merged));
}

function buildServerTokenPool(): TokenEntry[] {
  return getServerConfiguredKeys().map((key, idx) => ({
    key,
    slotLabel: `Key #${idx + 1}`,
    provider: detectProvider(key),
  }));
}

function stripDataUrlPrefix(dataUrl?: string): {
  base64: string;
  mimeType: string;
} | null {
  if (!dataUrl) return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);

  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: "image/jpeg", base64: dataUrl };
}

function buildValidationPrompt(req: AIValidationRequest): string {
  const langName = LOCALE_LANGUAGE_NAMES[req.locale] ?? "English";
  const metricsJson = JSON.stringify(req.sensorMetrics ?? {});
  const spec = getChallengeSpec(req.challengeType);
  const target = req.targetPrompt ?? spec.copy.en.targetPrompt;
  const jsonRule = `Reply ONLY valid JSON: {"passed": boolean, "confidence": number, "feedback": "1 short plain sentence in ${langName}, no emojis, no em-dashes"}.`;

  switch (req.challengeType) {
    case "typing_oath":
      return `Validate a bedtime unlock reflection. User typed: "${req.userText ?? ""}".
Check if it is coherent human writing of at least 10 words explaining a real reason (reject keyboard mashing or repeated filler words).
${jsonRule}`;

    case "sleep_apology":
      return `Validate a playful bedtime apology note written to tomorrow morning's self. User typed: "${req.userText ?? ""}".
Pass if it is genuine, readable human writing apologizing to tomorrow's self for staying up late (humor is welcome; reject gibberish or repeated filler words).
${jsonRule}`;

    case "sleep_haiku":
      return `Validate a short midnight sleep poem or rhyme about putting the phone away and going to sleep. User typed: "${req.userText ?? ""}".
Pass if it is a readable short poem, rhyme, or haiku related to sleep, bedtime, or stopping phone scrolling (reject random gibberish or off-topic filler).
${jsonRule}`;

    case "camera_pose":
    case "sleepy_salute":
    case "yawn_freeze":
      return `Validate a bedtime camera pose check (${req.challengeType}). Requested pose: "${target}".
Sensor metrics: ${metricsJson}. If an image is attached, verify a real person is visible performing or approximating the requested pose (reject covered black frames or empty walls).
${jsonRule}`;

    case "mic_humming":
    case "whisper_pledge":
    case "slow_exhale":
      return `Validate a quiet bedtime microphone check (${req.challengeType}). Expected sound: "${target}".
Acoustic metrics: ${metricsJson}. If audio is attached, verify calm quiet vocal/breath sound inside the nighttime range rather than shouting or pure silence.
${jsonRule}`;

    case "orbit_object":
    case "charger_proof":
    case "dark_ceiling":
      return `Validate a bedtime room photo check (${req.challengeType}). Requested subject: "${target}".
Sensor metrics: ${metricsJson}. If an image is attached, verify a real bedroom, ceiling, lamp, charger, or sleep-related object is visible and the camera is not covered black.
${jsonRule}`;

    case "camera_sway":
    case "slow_head_nod":
    case "gentle_wave":
      return `Validate a gentle bedtime camera motion check (${req.challengeType}). Expected movement: "${target}".
Motion metrics: ${metricsJson}. If image frame(s) are attached, confirm a real person is visible in front of the camera performing calm motion (reject covered black frames).
${jsonRule}`;
  }
}

interface ProviderCallResult {
  ok: boolean;
  rateLimited: boolean;
  httpStatus: number;
  parsed?: { passed: boolean; confidence: number; feedback: string };
}

function safeParseJsonVerdict(rawText: string): { passed: boolean; confidence: number; feedback: string } | null {
  try {
    const cleaned = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1) return null;
    const obj = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as {
      passed?: unknown;
      confidence?: unknown;
      feedback?: unknown;
    };

    if (typeof obj.passed !== "boolean") return null;
    const confidence = typeof obj.confidence === "number" ? Math.max(0, Math.min(1, obj.confidence)) : 0.85;
    const feedback = typeof obj.feedback === "string" && obj.feedback.trim().length > 0 ? obj.feedback.replace(/[\u2013\u2014]/g, "-") : "OK";

    return { passed: obj.passed, confidence, feedback };
  } catch {
    return null;
  }
}

async function callGeminiApi(apiKey: string, req: AIValidationRequest, prompt: string, signal: AbortSignal): Promise<ProviderCallResult> {
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];

  const img1 = stripDataUrlPrefix(req.imageBase64);
  if (img1) {
    parts.push({
      inline_data: { mime_type: img1.mimeType, data: img1.base64 },
    });
  }

  const img2 = stripDataUrlPrefix(req.secondaryImageBase64);
  if (img2) {
    parts.push({
      inline_data: { mime_type: img2.mimeType, data: img2.base64 },
    });
  }

  if (req.audioBase64) {
    const aud = stripDataUrlPrefix(req.audioBase64);
    if (aud) {
      parts.push({
        inline_data: {
          mime_type: req.audioMimeType || aud.mimeType || "audio/webm",
          data: aud.base64,
        },
      });
    }
  }

  // Supports both AQ. and AIza key formats on Google Generative Language API.
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
    signal,
  });

  if (!response.ok) {
    return {
      ok: false,
      httpStatus: response.status,
      rateLimited: response.status === 429 || response.status === 503,
    };
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  const parsed = safeParseJsonVerdict(text);

  if (!parsed) {
    return { ok: false, rateLimited: false, httpStatus: 200 };
  }
  return { ok: true, rateLimited: false, httpStatus: 200, parsed };
}

async function callChatCompletionsApi(provider: "groq" | "openrouter", apiKey: string, prompt: string, signal: AbortSignal): Promise<ProviderCallResult> {
  const endpoint = provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
  const model = provider === "groq" ? "openai/gpt-oss-20b" : "openrouter/free";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "User-Agent": "SnoozeRoutine/1.0",
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      messages: [{ role: "user", content: prompt }],
    }),
    signal,
  });

  if (!response.ok) {
    return {
      ok: false,
      rateLimited: response.status === 429 || response.status === 503,
      httpStatus: response.status,
    };
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const text = data.choices?.[0]?.message?.content ?? "";
  const parsed = safeParseJsonVerdict(text);

  if (!parsed) {
    return { ok: false, rateLimited: false, httpStatus: 200 };
  }
  return { ok: true, rateLimited: false, httpStatus: 200, parsed };
}

const FALLBACK_MESSAGES: Record<Locale, { pass: string; failOath: string; failSensor: string }> = {
  id: {
    pass: "Verifikasi tantangan berhasil.",
    failOath: "Alasan terlalu singkat atau tidak jelas (minimal 12 kata).",
    failSensor: "Bukti sensor belum memenuhi ambang kestabilan. Silakan ulangi.",
  },
  en: {
    pass: "Challenge verification passed.",
    failOath: "Reason is too short or unclear (at least 12 words required).",
    failSensor: "Sensor reading stayed below threshold. Please retry.",
  },
  zh: {
    pass: "挑战验证已通过。",
    failOath: "填写的理由过短或不清晰（至少需要12个词）。",
    failSensor: "传感器数据未达到稳定要求，请重试。",
  },
  es: {
    pass: "Verificación del reto completada.",
    failOath: "El motivo es demasiado breve o poco claro (mínimo 12 palabras).",
    failSensor: "La lectura del sensor no alcanzó el umbral. Inténtalo de nuevo.",
  },
  ja: {
    pass: "チャレンジの確認が完了しました。",
    failOath: "理由が短すぎるか不明確です（12語以上で入力してください）。",
    failSensor: "センサーの安定度が基準に達していません。もう一度お試しください。",
  },
};

function evaluateLocalSensorGuard(req: AIValidationRequest): {
  passed: boolean;
  confidence: number;
  feedback: string;
} {
  const msg = FALLBACK_MESSAGES[req.locale] ?? FALLBACK_MESSAGES.en;
  const spec = getChallengeSpec(req.challengeType);

  if (spec.mode === "typing") {
    const text = (req.userText ?? "").trim();
    const words = text.split(/\s+/).filter((w) => w.length >= 2);
    const unique = new Set(words.map((w) => w.toLowerCase()));
    const hasMash = /(.)\1{4,}|asdf|qwerty|zxcv/i.test(text);
    const isCjk = req.locale === "zh" || req.locale === "ja";
    const minWords = isCjk ? 1 : spec.requiresExactOath ? 12 : 8;
    const minChars = isCjk ? 16 : 24;
    const oathOk = spec.requiresExactOath ? Boolean(req.sensorMetrics?.exactOathMatched) : true;

    if (!oathOk || text.length < minChars || words.length < minWords || (minWords > 1 && unique.size < 5) || hasMash) {
      return { passed: false, confidence: 0.95, feedback: msg.failOath };
    }
    return { passed: true, confidence: 0.9, feedback: msg.pass };
  }

  if (spec.mode === "pose") {
    const ok = Boolean(req.imageBase64 && req.imageBase64.length > 800) && (req.sensorMetrics?.stabilityScore ?? 0) >= 0.55;
    return {
      passed: ok,
      confidence: 0.88,
      feedback: ok ? msg.pass : msg.failSensor,
    };
  }

  if (spec.mode === "mic") {
    const ok = (req.sensorMetrics?.steadyRatio ?? 0) >= 0.5;
    return {
      passed: ok,
      confidence: 0.88,
      feedback: ok ? msg.pass : msg.failSensor,
    };
  }

  if (spec.mode === "object") {
    const ok = Boolean(req.imageBase64 && req.imageBase64.length > 800);
    return {
      passed: ok,
      confidence: 0.87,
      feedback: ok ? msg.pass : msg.failSensor,
    };
  }

  const ok = (req.sensorMetrics?.motionScore ?? 0) >= 0.45;
  return {
    passed: ok,
    confidence: 0.87,
    feedback: ok ? msg.pass : msg.failSensor,
  };
}

export async function validateChallengeWithMultiTokenAI(req: AIValidationRequest): Promise<AIValidationResponse> {
  const spec = getChallengeSpec(req.challengeType);
  if (spec.mode === "typing") {
    const guard = evaluateLocalSensorGuard(req);

    if (!guard.passed) {
      return {
        passed: false,
        confidence: guard.confidence,
        feedback: guard.feedback,
        providerUsed: "guard",
        rotatedCount: 0,
        traces: [],
      };
    }
  }

  const pool = buildServerTokenPool();
  const traces: TokenAttemptTrace[] = [];

  if (pool.length === 0) {
    const local = evaluateLocalSensorGuard(req);
    return {
      passed: local.passed,
      confidence: local.confidence,
      feedback: local.feedback,
      providerUsed: "local-sensor",
      rotatedCount: 0,
      traces: [],
    };
  }

  const now = Date.now();
  const startIdx = roundRobinCursor % pool.length;
  roundRobinCursor = (roundRobinCursor + 1) % pool.length;

  const hasMultimodalMedia = Boolean(req.imageBase64 || req.audioBase64);
  const healthy: TokenEntry[] = [];
  const cooling: TokenEntry[] = [];

  for (let i = 0; i < pool.length; i++) {
    const entry = pool[(startIdx + i) % pool.length];
    const cd = tokenCooldownMap.get(entry.key);

    if (cd && cd.cooldownUntil > now) {
      cooling.push(entry);
    } else {
      healthy.push(entry);
    }
  }

  // Prioritize multimodal Gemini tokens first when verifying camera frames or mic audio.
  if (hasMultimodalMedia) {
    healthy.sort((a, b) => (a.provider === "gemini" && b.provider !== "gemini" ? -1 : b.provider === "gemini" && a.provider !== "gemini" ? 1 : 0));
  }

  const queue = [...healthy, ...cooling].slice(0, 6);
  const prompt = buildValidationPrompt(req);
  let rotatedCount = 0;

  for (let i = 0; i < queue.length; i++) {
    const tokenEntry = queue[i];
    if (i > 0) {
      rotatedCount += 1;
      await new Promise((r) => setTimeout(r, 150 * i));
    }

    const startedAt = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const result =
        tokenEntry.provider === "gemini"
          ? await callGeminiApi(tokenEntry.key, req, prompt, controller.signal)
          : await callChatCompletionsApi(tokenEntry.provider, tokenEntry.key, prompt, controller.signal);

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - startedAt;

      if (result.ok && result.parsed) {
        tokenCooldownMap.delete(tokenEntry.key);
        traces.push({
          attempt: i + 1,
          tokenSlot: tokenEntry.slotLabel,
          provider: tokenEntry.provider,
          status: "success",
          httpStatus: result.httpStatus,
          latencyMs,
        });

        return {
          passed: result.parsed.passed,
          confidence: result.parsed.confidence,
          feedback: result.parsed.feedback,
          providerUsed: `${tokenEntry.provider} (${tokenEntry.slotLabel})`,
          rotatedCount,
          traces,
        };
      }

      tokenCooldownMap.set(tokenEntry.key, {
        cooldownUntil: Date.now() + (result.rateLimited ? 60_000 : 120_000),
        failures: (tokenCooldownMap.get(tokenEntry.key)?.failures ?? 0) + 1,
      });

      traces.push({
        attempt: i + 1,
        tokenSlot: tokenEntry.slotLabel,
        provider: tokenEntry.provider,
        status: result.rateLimited ? "rate_limited" : "error",
        httpStatus: result.httpStatus,
        latencyMs,
      });
    } catch {
      clearTimeout(timeoutId);
      tokenCooldownMap.set(tokenEntry.key, {
        cooldownUntil: Date.now() + 45_000,
        failures: (tokenCooldownMap.get(tokenEntry.key)?.failures ?? 0) + 1,
      });

      traces.push({
        attempt: i + 1,
        tokenSlot: tokenEntry.slotLabel,
        provider: tokenEntry.provider,
        status: "error",
        latencyMs: Date.now() - startedAt,
      });
    }
  }

  const fallback = evaluateLocalSensorGuard(req);
  return {
    passed: fallback.passed,
    confidence: fallback.confidence,
    feedback: fallback.feedback,
    providerUsed: "sensor-fallback",
    rotatedCount,
    traces,
  };
}
