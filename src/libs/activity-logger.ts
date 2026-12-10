import type { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type RecordActivityInput = {
  userId?: string | null
  action: string
  module: string
  description: string
  metadata?: Record<string, unknown> | null
  ipAddress?: string | null
  userAgent?: string | null
}

export async function recordActivityLog(
  input: RecordActivityInput,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma

  const data: Prisma.ActivityLogCreateInput = {
    action: input.action.trim().toUpperCase(),
    module: input.module.trim().toUpperCase(),
    description: input.description.trim(),
    ...(input.metadata !== undefined && input.metadata !== null
      ? { metadata: input.metadata as Prisma.InputJsonValue }
      : {}),
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
    ...(input.userId
      ? {
        user: {
          connect: { id: input.userId }
        }
      }
      : {})
  }

  return client.activityLog.create({ data })
}
