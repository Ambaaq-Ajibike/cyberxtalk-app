import "server-only";
import { z } from "zod";

const optionalProviderValue = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const normalized = value.trim();
    return normalized === "" || normalized.startsWith("replace_me_")
      ? undefined
      : normalized;
  },
  z.string().min(1).optional(),
);

const optionalProviderEmail = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const normalized = value.trim();
    return normalized === "" || normalized.startsWith("replace_me_")
      ? undefined
      : normalized;
  },
  z.email().optional(),
);

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  AUTH_URL: z.url().optional(),
  APP_URL: z.url().default("http://localhost:3000"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  OPENAI_API_KEY: optionalProviderValue,
  OPENAI_TRANSCRIPTION_MODEL: z.string().default("gpt-4o-mini-transcribe"),
  OPENAI_CLASSIFICATION_MODEL: z.string().default("gpt-5.6"),
  BREVO_API_KEY: optionalProviderValue,
  BREVO_SENDER_EMAIL: optionalProviderEmail,
  BREVO_SENDER_NAME: z.string().default("CyberXTalk"),
  BREVO_REPLY_TO_EMAIL: optionalProviderEmail,
  CLOUDINARY_CLOUD_NAME: optionalProviderValue,
  CLOUDINARY_API_KEY: optionalProviderValue,
  CLOUDINARY_API_SECRET: optionalProviderValue,
  CLOUDINARY_FOLDER: z.string().trim().min(1).default("cyberxtalk"),
  PROVIDER_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1_000)
    .max(120_000)
    .default(30_000),
  PROVIDER_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(4),
});

export type Environment = z.infer<typeof environmentSchema>;

let cachedEnvironment: Environment | undefined;

export function getEnvironment(): Environment {
  cachedEnvironment ??= environmentSchema.parse(process.env);
  return cachedEnvironment;
}
