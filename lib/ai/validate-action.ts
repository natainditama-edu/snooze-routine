"use server";

import { headers } from "next/headers";
import type { AIValidationRequest, AIValidationResponse } from "../types";
import { buildErrorEnvelope, buildSuccessEnvelope, type ApiStandardEnvelope } from "../utils/api-response";
import { checkIpRateLimit, extractClientIp, parseAndValidateAiPayload, verifySameOriginHeaders } from "../utils/request-security";
import { validateChallengeWithMultiTokenAI } from "./token-rotator";

export async function validateChallengeOnServer(rawPayload: AIValidationRequest): Promise<ApiStandardEnvelope<AIValidationResponse>> {
  const headerStore = await headers();

  if (!verifySameOriginHeaders(headerStore)) {
    return buildErrorEnvelope({
      status: 403,
      code: "FORBIDDEN_CROSS_ORIGIN_REQUEST",
      message: "Request rejected because the Origin header does not match an authorized application host.",
      error: {
        reason: "Cross-origin action invocations are blocked to protect AI validation quotas.",
        suggestion: "Submit the challenge from the same application origin or an allowlisted tunnel domain.",
      },
    });
  }

  const rate = checkIpRateLimit(extractClientIp(headerStore));
  if (!rate.allowed) {
    return buildErrorEnvelope({
      status: 429,
      code: "RATE_LIMIT_EXCEEDED",
      message: `Rate limit exceeded for challenge verification. Please wait ${rate.retryAfterSeconds} seconds before retrying.`,
      error: {
        reason: "Client exceeded the maximum of 25 validation requests within a 60-second window.",
        suggestion: "Wait for the cooldown window before submitting another challenge attempt.",
        retryAfterSeconds: rate.retryAfterSeconds,
      },
    });
  }

  const validated = parseAndValidateAiPayload(rawPayload);
  if (!validated) {
    return buildErrorEnvelope({
      status: 422,
      code: "INVALID_VALIDATION_PAYLOAD",
      message: "Challenge verification payload failed schema validation. Check challengeType, locale, media data URLs, and sensorMetrics.",
      error: {
        reason: "One or more fields are missing or violate allowed payload constraints.",
        suggestion: "Ensure challengeType, locale, sensorMetrics, and media Data URLs match the expected format.",
      },
    });
  }

  try {
    const verdict = await validateChallengeWithMultiTokenAI(validated);

    return buildSuccessEnvelope({
      status: 200,
      code: verdict.passed ? "CHALLENGE_VERIFICATION_PASSED" : "CHALLENGE_VERIFICATION_FAILED",
      message: verdict.passed
        ? "Challenge verification succeeded. The submitted proof satisfied bedtime unlock requirements."
        : "Challenge verification did not pass. Check data.feedback for localized guidance and retry.",
      data: verdict,
    });
  } catch {
    return buildErrorEnvelope({
      status: 500,
      code: "INTERNAL_VALIDATION_ERROR",
      message: "An unexpected internal error occurred while evaluating the challenge proof. Please try again.",
      error: {
        reason: "The server validation pipeline encountered an unhandled runtime exception.",
        suggestion: "Retry the challenge verification shortly.",
      },
    });
  }
}
