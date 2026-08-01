import "server-only";
import type { AdminStore, AdminUserRow, AuditLogRow, PageResult } from "@/application/ports/admin-store";
import { prisma } from "@/infrastructure/database/prisma";

export class PrismaAdminStore implements AdminStore {
  async listUsers(page: number, pageSize: number): Promise<PageResult<AdminUserRow>> {
    const [total, users] = await prisma.$transaction([
      prisma.user.count({ where: { isAnonymous: false } }),
      prisma.user.findMany({
        where: { isAnonymous: false },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: { select: { reports: true } },
          sessions: { where: { expires: { gt: new Date() } }, select: { id: true } },
        },
      }),
    ]);
    return makePage(users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified !== null,
      disabled: user.disabledAt !== null,
      reportCount: user._count.reports,
      activeSessionCount: user.sessions.length,
      createdAt: user.createdAt.toISOString(),
    })), page, pageSize, total);
  }

  async listAuditLogs(page: number, pageSize: number): Promise<PageResult<AuditLogRow>> {
    const [total, events] = await prisma.$transaction([
      prisma.auditEvent.count(),
      prisma.auditEvent.findMany({
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          actor: { select: { name: true, email: true } },
          report: { select: { reference: true } },
        },
      }),
    ]);
    return makePage(events.map((event) => ({
      id: event.id,
      action: event.action,
      targetType: event.targetType,
      targetId: event.targetId,
      actorName: event.actor?.name ?? null,
      actorEmail: event.actor?.email ?? null,
      reportReference: event.report?.reference ?? null,
      correlationId: event.correlationId,
      createdAt: event.createdAt.toISOString(),
    })), page, pageSize, total);
  }
}

function makePage<T>(items: ReadonlyArray<T>, page: number, pageSize: number, total: number): PageResult<T> {
  return { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
