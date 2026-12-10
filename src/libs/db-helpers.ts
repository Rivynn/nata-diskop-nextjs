import type { Prisma } from '@/generated/prisma/client'
import { AuditAction, VendorStatus } from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type RecordActivityInput = {
  userId?: string | null
  actorName?: string | null
  activity?: string | null
  action: string
  auditAction?: AuditAction | null
  module: string
  description: string
  reason?: string | null
  status?: 'success' | 'failed'
  targetType?: string | null
  targetId?: string | null
  targetName?: string | null
  oldValues?: Record<string, unknown> | null
  newValues?: Record<string, unknown> | null
  metadata?: Record<string, unknown> | null
  ipAddress?: string | null
  location?: string | null
  device?: string | null
  browser?: string | null
  userAgent?: string | null
}

export async function recordActivityLog(
  input: RecordActivityInput,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma
  const normalizedAction = input.action.trim().toUpperCase()
  const normalizedModule = input.module.trim().toUpperCase()

  const data: Prisma.ActivityLogCreateInput = {
    actorName: input.actorName?.trim() || null,
    activity: input.activity?.trim() || `${normalizedAction} ${normalizedModule}`,
    action: normalizedAction,
    auditAction: input.auditAction ?? null,
    module: normalizedModule,
    description: input.description.trim(),
    reason: input.reason?.trim() || null,
    status: input.status ?? 'success',
    targetType: input.targetType?.trim() || null,
    targetId: input.targetId?.trim() || null,
    targetName: input.targetName?.trim() || null,
    ...(input.oldValues !== undefined && input.oldValues !== null
      ? { oldValues: input.oldValues as Prisma.InputJsonValue }
      : {}),
    ...(input.newValues !== undefined && input.newValues !== null
      ? { newValues: input.newValues as Prisma.InputJsonValue }
      : {}),
    ...(input.metadata !== undefined && input.metadata !== null
      ? { metadata: input.metadata as Prisma.InputJsonValue }
      : {}),
    ipAddress: input.ipAddress ?? null,
    location: input.location ?? null,
    device: input.device ?? null,
    browser: input.browser ?? null,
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

/**
 * Generate kode unik berformat PREFIX-YYYY-0001 (mis. VND-2026-0001).
 * Dipanggil di dalam prisma.$transaction agar urutan lebih konsisten.
 */
export async function generateYearlyCode(
  prefix: 'VND' | 'PST' | 'TRN' | 'TRG' | 'CRT',
  tx?: Prisma.TransactionClient
): Promise<string> {
  const client = tx ?? prisma
  const year = new Date().getFullYear()
  const codePrefix = `${prefix}-${year}-`

  if (prefix === 'VND') {
    const lastVendor = await client.vendor.findFirst({
      where: { vendorCode: { startsWith: codePrefix } },
      orderBy: { vendorCode: 'desc' },
      select: { vendorCode: true }
    })

    const lastSeq = lastVendor
      ? parseInt(lastVendor.vendorCode.replace(codePrefix, ''), 10) || 0
      : 0

    return `${codePrefix}${String(lastSeq + 1).padStart(4, '0')}`
  }

  throw new Error(`Prefix kode ${prefix} belum didukung di generateYearlyCode`)
}

export type UpdateVendorStatusInput = {
  vendorPublicId: string
  toStatus: VendorStatus
  reason: string
  actorUserId: string
  actorName?: string | null
  ipAddress?: string | null
  userAgent?: string | null
}

/**
 * Mengubah status Vendor secara atomik (ACID):
 * 1. Update status, adminNotes, dan data approval di tabel vendors
 * 2. Simpan riwayat perubahan ke vendor_status_histories
 * 3. Catat audit trail lengkap (oldValues & newValues) ke activity_logs
 */
export async function updateVendorStatus(
  input: UpdateVendorStatusInput,
  tx?: Prisma.TransactionClient
) {
  const run = async (client: Prisma.TransactionClient) => {
    const existing = await client.vendor.findFirstOrThrow({
      where: {
        publicId: input.vendorPublicId,
        deletedAt: null
      }
    })

    const now = new Date()
    const isApproving = input.toStatus === VendorStatus.ACTIVE

    const updated = await client.vendor.update({
      where: { id: existing.id },
      data: {
        status: input.toStatus,
        adminNotes: input.reason.trim(),
        updatedBy: { connect: { id: input.actorUserId } },
        ...(isApproving
          ? {
            approvedBy: { connect: { id: input.actorUserId } },
            approvedAt: now
          }
          : {})
      }
    })

    await client.vendorStatusHistory.create({
      data: {
        vendor: { connect: { id: existing.id } },
        fromStatus: existing.status,
        toStatus: input.toStatus,
        reason: input.reason.trim(),
        changedBy: { connect: { id: input.actorUserId } }
      }
    })

    await recordActivityLog(
      {
        userId: input.actorUserId,
        actorName: input.actorName ?? null,
        activity: `Ubah status vendor ${existing.companyName} ke ${input.toStatus}`,
        action: 'STATUS_CHANGE',
        auditAction: isApproving ? AuditAction.APPROVE : AuditAction.STATUS_CHANGE,
        module: 'VENDOR',
        description: `Status vendor "${existing.companyName}" (${existing.vendorCode}) diubah dari ${existing.status} menjadi ${input.toStatus}.`,
        reason: input.reason.trim(),
        targetType: 'Vendor',
        targetId: existing.publicId,
        targetName: existing.companyName,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        oldValues: {
          status: existing.status,
          adminNotes: existing.adminNotes,
          approvedAt: existing.approvedAt
        },
        newValues: {
          status: updated.status,
          adminNotes: updated.adminNotes,
          approvedAt: updated.approvedAt
        }
      },
      client
    )

    return updated
  }

  return tx ? run(tx) : prisma.$transaction(run)
}

/**
 * Mengaktifkan satu tanda tangan milik user dan menonaktifkan tanda tangan lainnya
 * secara atomik dalam satu transaksi ACID.
 */
export async function setActiveUserSignature(
  params: {
    userId: string
    signaturePublicId: string
    actorName?: string | null
    ipAddress?: string | null
    userAgent?: string | null
  },
  tx?: Prisma.TransactionClient
) {
  const run = async (client: Prisma.TransactionClient) => {
    const target = await client.userSignature.findFirstOrThrow({
      where: {
        publicId: params.signaturePublicId,
        userId: params.userId
      }
    })

    await client.userSignature.updateMany({
      where: {
        userId: params.userId,
        id: { not: target.id },
        isActive: true
      },
      data: {
        isActive: false
      }
    })

    const activated = await client.userSignature.update({
      where: { id: target.id },
      data: {
        isActive: true,
        revokedAt: null
      }
    })

    await recordActivityLog(
      {
        userId: params.userId,
        actorName: params.actorName ?? null,
        activity: `Aktifkan tanda tangan versi v${target.version}`,
        action: 'UPDATE',
        auditAction: AuditAction.UPDATE,
        module: 'SIGNATURE',
        description: `Mengaktifkan tanda tangan digital versi ${target.version}.`,
        targetType: 'UserSignature',
        targetId: target.publicId,
        targetName: `Signature v${target.version}`,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        newValues: {
          version: target.version,
          isActive: true
        }
      },
      client
    )

    return activated
  }

  return tx ? run(tx) : prisma.$transaction(run)
}


export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export async function upsertExpertiseWithAudit(params: {
  publicId?: string
  name: string
  slug?: string
  description?: string | null
  notes?: string | null
  actorUserId: string
  actorName?: string | null
  ipAddress?: string | null
  userAgent?: string | null
}) {
  const cleanName = params.name.trim()
  const cleanSlug = (params.slug?.trim() || toSlug(cleanName)).toLowerCase()

  return prisma.$transaction(async (tx) => {
    if (params.publicId) {
      const existing = await tx.expertise.findFirstOrThrow({
        where: { publicId: params.publicId, deletedAt: null }
      })

      const updated = await tx.expertise.update({
        where: { id: existing.id },
        data: {
          name: cleanName,
          slug: cleanSlug,
          description: params.description ?? null,
          notes: params.notes ?? null,
          updatedBy: { connect: { id: params.actorUserId } }
        }
      })

      await recordActivityLog(
        {
          userId: params.actorUserId,
          actorName: params.actorName ?? null,
          activity: `Ubah keahlian ${updated.name}`,
          action: 'UPDATE',
          auditAction: AuditAction.UPDATE,
          module: 'EXPERTISE',
          description: `Mengubah data keahlian "${existing.name}" menjadi "${updated.name}".`,
          reason: params.notes ?? null,
          targetType: 'Expertise',
          targetId: updated.publicId,
          targetName: updated.name,
          ipAddress: params.ipAddress,
          userAgent: params.userAgent,
          oldValues: {
            name: existing.name,
            slug: existing.slug,
            description: existing.description,
            notes: existing.notes
          },
          newValues: {
            name: updated.name,
            slug: updated.slug,
            description: updated.description,
            notes: updated.notes
          }
        },
        tx
      )

      return updated
    }

    const created = await tx.expertise.create({
      data: {
        name: cleanName,
        slug: cleanSlug,
        description: params.description ?? null,
        notes: params.notes ?? null,
        createdBy: { connect: { id: params.actorUserId } },
        updatedBy: { connect: { id: params.actorUserId } }
      }
    })

    await recordActivityLog(
      {
        userId: params.actorUserId,
        actorName: params.actorName ?? null,
        activity: `Tambah keahlian ${created.name}`,
        action: 'CREATE',
        auditAction: AuditAction.CREATE,
        module: 'EXPERTISE',
        description: `Menambahkan keahlian baru "${created.name}" (${created.slug}).`,
        reason: params.notes ?? null,
        targetType: 'Expertise',
        targetId: created.publicId,
        targetName: created.name,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        newValues: {
          name: created.name,
          slug: created.slug,
          description: created.description,
          notes: created.notes
        }
      },
      tx
    )

    return created
  })
}

export async function softDeleteExpertiseWithAudit(params: {
  publicId: string
  reason?: string | null
  actorUserId: string
  actorName?: string | null
  ipAddress?: string | null
  userAgent?: string | null
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.expertise.findFirstOrThrow({
      where: { publicId: params.publicId, deletedAt: null },
      include: {
        _count: {
          select: { trainers: true }
        }
      }
    })

    if (existing._count.trainers > 0) {
      throw new Error('EXPERTISE_IN_USE')
    }

    const deleted = await tx.expertise.update({
      where: { id: existing.id },
      data: {
        isActive: false,
        deletedAt: new Date(),
        deletedBy: { connect: { id: params.actorUserId } },
        ...(params.reason ? { notes: params.reason.trim() } : {})
      }
    })

    await recordActivityLog(
      {
        userId: params.actorUserId,
        actorName: params.actorName ?? null,
        activity: `Hapus keahlian ${existing.name}`,
        action: 'DELETE',
        auditAction: AuditAction.DELETE,
        module: 'EXPERTISE',
        description: `Menghapus keahlian "${existing.name}" (${existing.slug}).`,
        reason: params.reason ?? null,
        targetType: 'Expertise',
        targetId: existing.publicId,
        targetName: existing.name,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        oldValues: {
          name: existing.name,
          slug: existing.slug,
          isActive: existing.isActive
        }
      },
      tx
    )

    return deleted
  })
}
