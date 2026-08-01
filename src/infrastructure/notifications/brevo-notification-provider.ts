import "server-only";
import { BrevoClient } from "@getbrevo/brevo";
import { getEnvironment } from "@/config/env";
import { ApplicationError } from "@/domain/shared/application-error";

export class BrevoNotificationProvider {
  async send(input: {
    readonly recipientEmail: string;
    readonly recipientName: string;
    readonly subject: string;
    readonly text: string;
    readonly html: string;
  }): Promise<string | null> {
    const environment = getEnvironment();
    if (!environment.BREVO_API_KEY || !environment.BREVO_SENDER_EMAIL) {
      throw new ApplicationError(
        "PROVIDER_UNAVAILABLE",
        "Brevo is not configured.",
      );
    }
    const client = new BrevoClient({
      apiKey: environment.BREVO_API_KEY,
      timeoutInSeconds: Math.ceil(environment.PROVIDER_TIMEOUT_MS / 1_000),
      maxRetries: environment.PROVIDER_MAX_RETRIES,
    });
    const result = await client.transactionalEmails.sendTransacEmail({
      subject: input.subject,
      textContent: input.text,
      htmlContent: input.html,
      sender: {
        name: environment.BREVO_SENDER_NAME,
        email: environment.BREVO_SENDER_EMAIL,
      },
      to: [{ email: input.recipientEmail, name: input.recipientName }],
      ...(environment.BREVO_REPLY_TO_EMAIL
        ? {
            replyTo: {
              email: environment.BREVO_REPLY_TO_EMAIL,
              name: environment.BREVO_SENDER_NAME,
            },
          }
        : {}),
    });
    return "messageId" in result && typeof result.messageId === "string"
      ? result.messageId
      : null;
  }
}
