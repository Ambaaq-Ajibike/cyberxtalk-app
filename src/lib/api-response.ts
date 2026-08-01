import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApplicationError } from "@/domain/shared/application-error";
import { getLogger } from "@/infrastructure/observability/logger";

const statusByCode = {
  VALIDATION_FAILED: 422,
  AUTHENTICATION_REQUIRED: 401,
  EMAIL_NOT_VERIFIED: 403,
  FORBIDDEN: 403,
  RESOURCE_NOT_FOUND: 404,
  RESOURCE_CONFLICT: 409,
  INVALID_STATE_TRANSITION: 409,
  CONCURRENCY_CONFLICT: 409,
  RATE_LIMIT_EXCEEDED: 429,
  UNSUPPORTED_MEDIA: 415,
  PAYLOAD_TOO_LARGE: 413,
  PROVIDER_UNAVAILABLE: 503,
  PROCESSING_FAILED: 500,
  INTERNAL_ERROR: 500,
} as const;

export async function withApiLogging(
  request: Request,
  operation: string,
  handler: (correlationId: string) => Promise<Response>,
): Promise<Response> {
  const startedAt = performance.now();
  const correlationId =
    request.headers.get("x-correlation-id")?.slice(0, 100) ?? randomUUID();
  const logger = getLogger();

  try {
    const response = await handler(correlationId);
    response.headers.set("x-correlation-id", correlationId);
    logger.info({
      event: "api.request.completed",
      correlationId,
      method: request.method,
      route: new URL(request.url).pathname,
      operation,
      statusCode: response.status,
      durationMs: Math.round(performance.now() - startedAt),
    });
    return response;
  } catch (error: unknown) {
    const response = toErrorResponse(error, correlationId);
    logger[response.status >= 500 ? "error" : "warn"]({
      event: "api.request.failed",
      correlationId,
      method: request.method,
      route: new URL(request.url).pathname,
      operation,
      statusCode: response.status,
      durationMs: Math.round(performance.now() - startedAt),
      errorCode:
        error instanceof ApplicationError ? error.code : "INTERNAL_ERROR",
      err: response.status >= 500 ? error : undefined,
    });
    return response;
  }
}

function toErrorResponse(error: unknown, correlationId: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        code: "VALIDATION_FAILED",
        message: "Correct the highlighted information and try again.",
        correlationId,
        fieldErrors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          code: issue.code.toUpperCase(),
          message: issue.message,
        })),
      },
      { status: 422 },
    );
  }

  if (error instanceof ApplicationError) {
    return NextResponse.json(
      {
        code: error.code,
        message: error.message,
        correlationId,
      },
      { status: statusByCode[error.code] },
    );
  }

  return NextResponse.json(
    {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
      correlationId,
    },
    { status: 500 },
  );
}
