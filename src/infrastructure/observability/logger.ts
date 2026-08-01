import "server-only";
import pino, { type Logger } from "pino";
import { getEnvironment } from "@/config/env";

let logger: Logger | undefined;

export function getLogger(): Logger {
  logger ??= pino({
    level: getEnvironment().LOG_LEVEL,
    base: { service: process.env.RENDER_SERVICE_NAME ?? "cyberxtalk-web" },
    redact: {
      paths: [
        "password",
        "passwordHash",
        "token",
        "authorization",
        "cookie",
        "req.headers.authorization",
        "req.headers.cookie",
        "*.narrative",
        "*.originalText",
      ],
      censor: "[REDACTED]",
    },
  });
  return logger;
}
