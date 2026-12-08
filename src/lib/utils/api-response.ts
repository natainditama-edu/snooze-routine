export type ApiSuccessCode = "AI_VALIDATION_SERVICE_STATUS" | "CHALLENGE_VERIFICATION_PASSED" | "CHALLENGE_VERIFICATION_FAILED";

export type ApiErrorCode =
  | "FORBIDDEN_CROSS_ORIGIN_REQUEST"
  | "RATE_LIMIT_EXCEEDED"
  | "UNSUPPORTED_CONTENT_TYPE"
  | "EMPTY_REQUEST_BODY"
  | "PAYLOAD_TOO_LARGE"
  | "INVALID_JSON_SYNTAX"
  | "INVALID_VALIDATION_PAYLOAD"
  | "INTERNAL_VALIDATION_ERROR";

export interface ApiResponseMeta {
  requestId: string;
  timestamp: string;
}

export interface ApiErrorDetail {
  reason: string;
  suggestion: string;
  retryAfterSeconds?: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  status: number;
  code: ApiSuccessCode;
  message: string;
  data: T;
  meta: ApiResponseMeta;
}

export interface ApiErrorEnvelope {
  success: false;
  status: number;
  code: ApiErrorCode;
  message: string;
  error: ApiErrorDetail;
  meta: ApiResponseMeta;
}

export type ApiStandardEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;

const BASE_SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
};

export function createResponseMeta(): ApiResponseMeta {
  const requestId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `req-${Date.now()}`;
  return {
    requestId,
    timestamp: new Date().toISOString(),
  };
}

export function buildSuccessEnvelope<T>(params: { status?: number; code: ApiSuccessCode; message: string; data: T }): ApiSuccessEnvelope<T> {
  return {
    success: true,
    status: params.status ?? 200,
    code: params.code,
    message: params.message,
    data: params.data,
    meta: createResponseMeta(),
  };
}

export function buildErrorEnvelope(params: { status: number; code: ApiErrorCode; message: string; error: ApiErrorDetail }): ApiErrorEnvelope {
  return {
    success: false,
    status: params.status,
    code: params.code,
    message: params.message,
    error: params.error,
    meta: createResponseMeta(),
  };
}

export function createJsonSuccessResponse<T>(
  params: {
    status?: number;
    code: ApiSuccessCode;
    message: string;
    data: T;
  },
  extraHeaders?: Record<string, string>,
): Response {
  const body = buildSuccessEnvelope(params);

  return Response.json(body, {
    status: body.status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      "X-Request-Id": body.meta.requestId,
      ...extraHeaders,
    },
  });
}

export function createJsonErrorResponse(
  params: {
    status: number;
    code: ApiErrorCode;
    message: string;
    error: ApiErrorDetail;
  },
  extraHeaders?: Record<string, string>,
): Response {
  const body = buildErrorEnvelope(params);

  return Response.json(body, {
    status: body.status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      "X-Request-Id": body.meta.requestId,
      ...extraHeaders,
    },
  });
}
