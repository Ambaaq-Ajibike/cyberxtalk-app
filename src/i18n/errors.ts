import { ApiClientError } from "@/services/api-client";
import type { Translator } from "./translator";
export const errorMessages: Readonly<Record<string, string>> = {
  AUTHENTICATION_REQUIRED: "Please sign in again.",
  EMAIL_NOT_VERIFIED: "Please verify your email before continuing.",
  FORBIDDEN: "You do not have permission for this action.",
  RESOURCE_NOT_FOUND: "This item could not be found.",
  RESOURCE_CONFLICT: "This report has changed. Refresh and try again.",
  CONCURRENCY_CONFLICT: "This report has changed. Refresh and try again.",
  RATE_LIMIT_EXCEEDED: "Too many requests. Please try again later.",
  VALIDATION_FAILED: "Check the information you entered and try again.",
  INVALID_STATE_TRANSITION: "This action is unavailable in the report's current state.",
  UNSUPPORTED_MEDIA: "This file type is not supported.",
  PAYLOAD_TOO_LARGE: "This file is too large.",
  PROVIDER_UNAVAILABLE: "The service is temporarily unavailable. Try again later.",
  PROCESSING_FAILED: "The action failed.",
  INTERNAL_ERROR: "The action failed.",
};
export function errorMessage(error: unknown, t: Translator): string {
  if (error instanceof ApiClientError && error.payload.code === "RESOURCE_CONFLICT" && error.payload.message === "An account already exists for this email address.") return t("An account with this email already exists.");
  return t(error instanceof ApiClientError ? (Object.hasOwn(errorMessages, error.payload.code) ? errorMessages[error.payload.code]! : "The action failed.") : "The action failed.");
}
export function validationMessage(message: string | undefined, t: Translator): string {
  if (!message) return "";
  if (message === "Invalid email address") return t("Enter a valid email address.");
  if (["Include a lowercase letter.", "Include an uppercase letter.", "Include a number."].includes(message)) return t(message);
  return t("Check this field.");
}
