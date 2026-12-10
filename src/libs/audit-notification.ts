import 'server-only'
import { prisma } from '@/libs/prisma'
import { AuditAction, NotificationScope, Prisma } from '@/generated/prisma'

export async function recordActivityLog(params: {
  userId?: string | null
  actorName?: string | null
  action: string
  auditAction?: AuditAction
  module: string
  description: string
  targetType?: string
  targetId?: string
  targetName?: string
  oldValues?: Prisma.InputJsonValue
  newValues?: Prisma.InputJsonValue
  metadata?: Prisma.InputJsonValue
}) {
  return prisma.activityLog.create({
    data: {
      userId: params.userId ?? null,
      actorName: params.actorName ?? null,
      action: params.action,
      auditAction: params.auditAction ?? null,
      module: params.module,
      description: params.description,
      targetType: params.targetType ?? null,
      targetId: params.targetId ?? null,
      targetName: params.targetName ?? null,
      oldValues: params.oldValues,
      newValues: params.newValues,
      metadata: params.metadata
    }
  })
}

export async function createUserNotification(params: {
  recipientUserId: string
  category?: string
  title: string
  subtitle: string
  href?: string
  metadata?: Prisma.InputJsonValue
}) {
  return prisma.notification.create({
    data: {
      scope: NotificationScope.USER,
      userId: params.recipientUserId,
      category: params.category ?? 'GENERAL',
      title: params.title,
      subtitle: params.subtitle,
      href: params.href ?? null,
      metadata: params.metadata,
      recipients: {
        create: { userId: params.recipientUserId }
      },
      receipts: {
        create: { userId: params.recipientUserId }
      }
    }
  })
}
