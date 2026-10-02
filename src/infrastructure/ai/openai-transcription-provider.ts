import "server-only";
import OpenAI, { toFile } from "openai";
import { v2 as cloudinary } from "cloudinary";
import { getEnvironment } from "@/config/env";
import { ApplicationError } from "@/domain/shared/application-error";

export class OpenAiTranscriptionProvider {
  async transcribe(input: {
    readonly publicId: string;
    readonly resourceType: string;
    readonly fileName: string;
    readonly mimeType: string;
    readonly declaredLanguage?: string;
  }): Promise<{ readonly text: string; readonly model: string }> {
    const environment = getEnvironment();
    if (!environment.OPENAI_API_KEY) {
      throw new ApplicationError(
        "PROVIDER_UNAVAILABLE",
        "OpenAI transcription is not configured.",
      );
    }
    if (
      !environment.CLOUDINARY_CLOUD_NAME ||
      !environment.CLOUDINARY_API_KEY ||
      !environment.CLOUDINARY_API_SECRET
    ) {
      throw new ApplicationError(
        "PROVIDER_UNAVAILABLE",
        "Cloudinary is not configured.",
      );
    }

    cloudinary.config({
      cloud_name: environment.CLOUDINARY_CLOUD_NAME,
      api_key: environment.CLOUDINARY_API_KEY,
      api_secret: environment.CLOUDINARY_API_SECRET,
      secure: true,
    });
    const signedUrl = cloudinary.url(input.publicId, {
      resource_type: input.resourceType,
      type: "authenticated",
      sign_url: true,
      secure: true,
    });
    const media = await fetch(signedUrl, {
      signal: AbortSignal.timeout(environment.PROVIDER_TIMEOUT_MS),
    });
    if (!media.ok) {
      throw new ApplicationError(
        "PROCESSING_FAILED",
        "The voice report could not be retrieved.",
      );
    }
    const file = await toFile(await media.arrayBuffer(), input.fileName, {
      type: input.mimeType,
    });
    const openai = new OpenAI({
      apiKey: environment.OPENAI_API_KEY,
      timeout: environment.PROVIDER_TIMEOUT_MS,
      maxRetries: environment.PROVIDER_MAX_RETRIES,
    });
    const result = await openai.audio.transcriptions.create({
      file,
      model: environment.OPENAI_TRANSCRIPTION_MODEL,
      prompt: `Transcribe in the original spoken language; do not translate. The reporter selected ${input.declaredLanguage ?? "auto"}. Possible languages include English, Yoruba, Hausa, Igbo and Nigerian Pidgin. Preserve code-switching, names, numbers and cybersecurity terms. Do not invent words for unclear audio.`,
    });
    return { text: result.text, model: environment.OPENAI_TRANSCRIPTION_MODEL };
  }
}
