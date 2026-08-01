import type { Task } from "graphile-worker";
import { prisma } from "@/infrastructure/database/prisma";
import { getEnvironment } from "@/config/env";
import { getLogger } from "@/infrastructure/observability/logger";
import { BrevoNotificationProvider } from "@/infrastructure/notifications/brevo-notification-provider";
import { buildNotificationContent } from "@/infrastructure/notifications/email-templates";
import { sendNotificationJobSchema } from "@/validation/processing";

const provider = new BrevoNotificationProvider();

export const sendNotificationTask: Task = async (payload) => {
  const command = sendNotificationJobSchema.parse(payload);
  const logger = getLogger().child({
    operation: "send-notification",
    notificationId: command.notificationId,
  });
  const notification = await prisma.notification.findUnique({
    where: { id: command.notificationId },
    include: { user: true, report: true },
  });
  if (!notification) {
    logger.warn({ event: "notification.delivery.skipped", reason: "not-found" });
    return;
  }
  if (notification.status === "SENT") {
    logger.info({ event: "notification.delivery.skipped", reason: "already-sent" });
    return;
  }

  logger.info({
    event: "notification.delivery.started",
    templateKey: notification.templateKey,
    attempt: notification.attempts + 1,
  });
  await prisma.notification.update({
    where: { id: notification.id },
    data: { status: "SENDING", attempts: { increment: 1 } },
  });

  const content = buildNotificationContent(notification.templateKey, {
    name: notification.user.name,
    ...(notification.report?.reference
      ? { reportReference: notification.report.reference }
      : {}),
    ...((command.actionUrl ?? command.verificationUrl)
      ? { actionUrl: command.actionUrl ?? command.verificationUrl ?? "" }
      : {}),
    appUrl: getEnvironment().APP_URL,
  });
  try {
    const messageId = await provider.send({
      recipientEmail: notification.user.email,
      recipientName: notification.user.name,
      ...content,
    });
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: "SENT",
        providerMessageId: messageId,
        sentAt: new Date(),
      },
    });
    logger.info({
      event: "notification.delivery.sent",
      templateKey: notification.templateKey,
      provider: "BREVO",
      providerMessageId: messageId,
    });
  } catch (error: unknown) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: "FAILED", lastErrorCode: "DELIVERY_FAILED" },
    });
    logger.error({
      event: "notification.delivery.failed",
      templateKey: notification.templateKey,
      provider: "BREVO",
      err: error,
    });
    throw error;
  }
};
