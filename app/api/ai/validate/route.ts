import { connection, type NextRequest } from "next/server";
import { getServerConfiguredKeys, validateChallengeWithMultiTokenAI } from "@/lib/ai/token-rotator";
import { checkRateLimit, parseAndValidateAiPayload, verifySameOriginRequest } from "@/lib/security";

const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET() {
  await connection();
  const serverKeys = getServerConfiguredKeys();
  return Response.json(
    {
      serverKeysCount: serverKeys.length,
      ready: serverKeys.length > 0,
    },
    { headers: SECURITY_HEADERS },
  );
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return Response.json({ error: "Forbidden cross-origin request" }, { status: 403, headers: SECURITY_HEADERS });
  }

  const rate = checkRateLimit(request);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many validation attempts" },
      {
        status: 429,
        headers: {
          ...SECURITY_HEADERS,
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return Response.json({ error: "Unsupported content type" }, { status: 415, headers: SECURITY_HEADERS });
  }

  try {
    const rawText = await request.text();
    if (rawText.length > 2_200_000) {
      return Response.json({ error: "Payload exceeds maximum allowed size" }, { status: 413, headers: SECURITY_HEADERS });
    }

    const parsedJson: unknown = JSON.parse(rawText);
    const validated = parseAndValidateAiPayload(parsedJson);
    if (!validated) {
      return Response.json({ error: "Invalid validation payload schema" }, { status: 400, headers: SECURITY_HEADERS });
    }

    const verdict = await validateChallengeWithMultiTokenAI(validated);
    return Response.json(verdict, {
      status: 200,
      headers: SECURITY_HEADERS,
    });
  } catch {
    return Response.json({ error: "Malformed request payload" }, { status: 400, headers: SECURITY_HEADERS });
  }
}
