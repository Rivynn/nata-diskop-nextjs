import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { getAuthenticatedUserId } from '@/libs/auth-session'
import { mapCertificateRecord } from '@/libs/certificate-mapper'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

const CERTIFICATE_INCLUDE = {
  participant: {
    include: {
      user: {
        include: {
          participantProfile: true
        }
      }
    }
  },
  training: true,
  issuedBy: {
    select: {
      id: true,
      fullName: true,
      email: true
    }
  }
} as const

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const reason =
      typeof body?.reason === 'string' && body.reason.trim()
        ? body.reason.trim()
        : typeof body?.adminNotes === 'string' && body.adminNotes.trim()
          ? body.adminNotes.trim()
          : ''

    if (!reason) {
      return NextResponse.json(
        { message: 'Alasan pembatalan sertifikat wajib diisi.' },
        { status: 400 }
      )
    }

    const existing = await prisma.trainingCertificate.findUnique({
      where: { id },
      include: {
        participant: {
          include: { user: true }
        }
      }
    })

    if (!existing) {
      return NextResponse.json(
        { message: 'Data sertifikat tidak ditemukan.' },
        { status: 404 }
      )
    }

    const existingMetadata =
      existing.metadata && typeof existing.metadata === 'object'
        ? (existing.metadata as Record<string, unknown>)
        : {}

    const authUserId = await getAuthenticatedUserId().catch(() => null)
    const revokedById =
      typeof body?.revokedById === 'string' && body.revokedById.trim()
        ? body.revokedById.trim()
        : authUserId

    const updated = await prisma.$transaction(async tx => {
      const cert = await tx.trainingCertificate.update({
        where: { id: existing.id },
        data: {
          status: 'REVOKED',
          revokedAt: new Date(),
          revokedReason: reason,
          revokedById,
          metadata: {
            ...existingMetadata,
            adminNotes: reason
          }
        },
        include: CERTIFICATE_INCLUDE
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.trainingId,
          action: 'CERTIFICATE_REVOKED',
          description: `Sertifikat ${existing.certificateNumber} milik ${existing.participant.user.fullName} dibatalkan.`,
          notes: reason,
          changedById: revokedById
        }
      })

      return cert
    })

    void Promise.allSettled([
      ActivityLogService.record({
        userId: revokedById ?? null,
        activity: 'Membatalkan Sertifikat Pelatihan',
        action: 'delete',
        module: 'CERTIFICATE',
        description: `Sertifikat ${updated.certificateNumber} milik ${updated.participant.user.fullName} dibatalkan.`,
        reason,
        targetType: 'TrainingCertificate',
        targetId: updated.id,
        targetName: updated.certificateNumber
      }),
      NotificationService.create({
        scope: 'USER',
        userId: updated.participant.userId,
        category: 'CERTIFICATE',
        title: 'Sertifikat Pelatihan Dibatalkan',
        subtitle: `Sertifikat ${updated.certificateNumber} untuk "${updated.training.title}" dibatalkan. Alasan: ${reason}`,
        href: '/participants/certificates',
        avatarIcon: 'tabler-certificate-off',
        avatarColor: 'error'
      })
    ])

    return NextResponse.json({
      data: mapCertificateRecord(updated)
    })
  } catch (error) {
    console.error('[POST /api/certificates/[id]/revoke]', error)
    return NextResponse.json(
      { message: 'Gagal membatalkan sertifikat.' },
      { status: 500 }
    )
  }
}
