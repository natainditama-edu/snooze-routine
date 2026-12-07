import { connection, type NextRequest } from "next/server";
import { getServerConfiguredKeys, validateChallengeWithMultiTokenAI } from "@/lib/ai/token-rotator";
import type { ChallengeType, Locale } from "@/lib/types";
import { createJsonErrorResponse, createJsonSuccessResponse } from "@/lib/utils/api-response";
import { checkRateLimit, parseAndValidateAiPayload, verifySameOriginRequest } from "@/lib/utils/request-security";

const MAX_PAYLOAD_CHARACTERS = 2_200_000;

const SUPPORTED_CHALLENGES: readonly ChallengeType[] = ["typing_oath", "camera_pose", "mic_humming", "orbit_object", "camera_sway"];

const SUPPORTED_LOCALES: readonly Locale[] = ["id", "en", "zh", "es", "ja"];

export async function GET() {
  await connection();
  const serverKeys = getServerConfiguredKeys();
  const hasServerKeys = serverKeys.length > 0;

  return createJsonSuccessResponse({
    status: 200,
    code: "AI_VALIDATION_SERVICE_STATUS",
    message: hasServerKeys
      ? "AI challenge validation service is operational with multi-token failover protection."
      : "AI challenge validation service is running in local sensor verification mode because no external AI API keys are configured on the server.",
    data: {
      ready: hasServerKeys,
      mode: hasServerKeys ? "multi-provider-ai" : "local-sensor-fallback",
      serverKeysCount: serverKeys.length,
      supportedChallenges: SUPPORTED_CHALLENGES,
      supportedLocales: SUPPORTED_LOCALES,
    },
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return createJsonErrorResponse({
      status: 403,
      code: "FORBIDDEN_CROSS_ORIGIN_REQUEST",
      message: "Request rejected because the Origin header does not match an authorized application host.",
      error: {
        reason: "Cross-origin POST requests are blocked to protect AI validation quotas and prevent CSRF abuse.",
        suggestion: "Submit the validation request from the same application origin or an allowlisted tunnel domain.",
      },
    });
  }

  const rate = checkRateLimit(request);
  if (!rate.allowed) {
    return createJsonErrorResponse(
      {
        status: 429,
        code: "RATE_LIMIT_EXCEEDED",
        message: `Rate limit exceeded for challenge verification. Please wait ${rate.retryAfterSeconds} seconds before retrying.`,
        error: {
          reason: "Client exceeded the maximum of 25 validation requests within a 60-second window.",
          suggestion: "Wait until the Retry-After interval elapses before submitting a new challenge payload.",
          retryAfterSeconds: rate.retryAfterSeconds,
        },
      },
      {
        "Retry-After": String(rate.retryAfterSeconds),
      },
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return createJsonErrorResponse({
      status: 415,
      code: "UNSUPPORTED_CONTENT_TYPE",
      message: "Unsupported Content-Type header. This endpoint only accepts 'application/json' requests.",
      error: {
        reason: "The incoming Content-Type header is missing or does not specify JSON encoding.",
        suggestion: "Include the 'Content-Type: application/json' header and serialize the request body as JSON.",
      },
    });
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return createJsonErrorResponse({
      status: 400,
      code: "EMPTY_REQUEST_BODY",
      message: "Unable to read the request body stream. Please send a valid UTF-8 JSON payload.",
      error: {
        reason: "The HTTP request body stream could not be read.",
        suggestion: "Send a non-empty UTF-8 JSON object containing challengeType, locale, and sensorMetrics.",
      },
    });
  }

  if (!rawText.trim()) {
    return createJsonErrorResponse({
      status: 400,
      code: "EMPTY_REQUEST_BODY",
      message: "Request body cannot be empty. Provide a JSON object containing challenge verification fields.",
      error: {
        reason: "An empty request body was submitted to POST /api/ai/validate.",
        suggestion: "Provide a JSON payload with challengeType, locale, sensorMetrics, and optional media proof.",
      },
    });
  }

  if (rawText.length > MAX_PAYLOAD_CHARACTERS) {
    return createJsonErrorResponse({
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Request payload exceeds the 2.2 MB maximum allowed size for challenge verification.",
      error: {
        reason: `Serialized payload length (${rawText.length} characters) exceeds the ${MAX_PAYLOAD_CHARACTERS}-character limit.`,
        suggestion: "Compress camera frames to 320x240 JPEG and keep recorded audio clips under 220 KB.",
      },
    });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return createJsonErrorResponse({
      status: 400,
      code: "INVALID_JSON_SYNTAX",
      message: "Request body contains invalid JSON syntax and could not be parsed.",
      error: {
        reason: "JSON.parse failed on the submitted request body.",
        suggestion: "Verify that the request payload is well-formed JSON without trailing commas or unescaped characters.",
      },
    });
  }

  const validatedPayload = parseAndValidateAiPayload(parsedJson);
  if (!validatedPayload) {
    return createJsonErrorResponse({
      status: 422,
      code: "INVALID_VALIDATION_PAYLOAD",
      message: "Challenge verification payload failed schema validation. Check challengeType, locale, media data URLs, and sensorMetrics.",
      error: {
        reason: "One or more fields are missing, use an unsupported enum value, or violate media Data URL format rules.",
        suggestion: "Ensure challengeType is one of 'typing_oath', 'camera_pose', 'mic_humming', 'orbit_object', or 'camera_sway', and media fields use valid base64 data URLs.",
      },
    });
  }

  try {
    const verdict = await validateChallengeWithMultiTokenAI(validatedPayload);
    return createJsonSuccessResponse({
      status: 200,
      code: verdict.passed ? "CHALLENGE_VERIFICATION_PASSED" : "CHALLENGE_VERIFICATION_FAILED",
      message: verdict.passed
        ? "Challenge verification succeeded. The submitted proof satisfied bedtime unlock requirements."
        : "Challenge verification did not pass. Check data.feedback for localized guidance and retry.",
      data: verdict,
    });
  } catch {
    return createJsonErrorResponse({
      status: 500,
      code: "INTERNAL_VALIDATION_ERROR",
      message: "An unexpected internal error occurred while evaluating the challenge proof. Please try again.",
      error: {
        reason: "The server validation pipeline encountered an unhandled runtime exception.",
        suggestion: "Retry the challenge verification shortly. Internal credentials and stack traces are never exposed.",
      },
    });
  }
}
