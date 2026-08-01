import "dotenv/config";
import { run, type TaskList } from "graphile-worker";
import { getEnvironment } from "@/config/env";
import { getLogger } from "@/infrastructure/observability/logger";
import { processSubmittedReportTask } from "@/worker/tasks/process-submitted-report";
import { sendNotificationTask } from "@/worker/tasks/send-notification";
import { deleteCloudinaryAssetsTask } from "@/worker/tasks/delete-cloudinary-assets";

const tasks: TaskList = {
  process_submitted_report: processSubmittedReportTask,
  send_notification: sendNotificationTask,
  delete_cloudinary_assets: deleteCloudinaryAssetsTask,
};

async function main(): Promise<void> {
  const environment = getEnvironment();
  const logger = getLogger();
  const runner = await run({
    connectionString: environment.DATABASE_URL,
    concurrency: environment.WORKER_CONCURRENCY,
    taskList: tasks,
    noHandleSignals: true,
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ event: "worker.shutdown.started", signal });
    await runner.stop();
    logger.info({ event: "worker.shutdown.completed" });
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
  logger.info({
    event: "worker.started",
    concurrency: environment.WORKER_CONCURRENCY,
  });
}

main().catch((error: unknown) => {
  getLogger().fatal({ event: "worker.startup.failed", err: error });
  process.exitCode = 1;
});
