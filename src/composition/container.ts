import "server-only";
import { ReportUseCases } from "@/application/reporting/report-use-cases";
import { PrismaReportStore } from "@/infrastructure/database/prisma-report-store";
import { AdminUseCases } from "@/application/admin/admin-use-cases";
import { PrismaAdminStore } from "@/infrastructure/database/prisma-admin-store";

const reportStore = new PrismaReportStore();

export const container = {
  reports: new ReportUseCases(reportStore),
  admin: new AdminUseCases(new PrismaAdminStore()),
} as const;
