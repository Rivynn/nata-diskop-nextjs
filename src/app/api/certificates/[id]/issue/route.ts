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

function generateCertificateNumber(): string {
  const year = new Date().getFullYear()
  const randomDigits = String(Math.floor(10000 + Math.random() * 90000))
  return `CERT/${year}/${randomDigits}`
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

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

    const isDraftNumber = String(existing.certificateNumber ?? '').startsWith(
      'DRAFT-'
    )
    const certificateNumber =
      existing.certificateNumber && !isDraftNumber
        ? existing.certificateNumber
        : generateCertificateNumber()

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, '') || ''
    const verificationUrl = `${baseUrl}/verify/certificate/${encodeURIComponent(
      certificateNumber.replace(/\//g, '-')
    )}`

    const existingMetadata =
      existing.metadata && typeof existing.metadata === 'object'
        ? (existing.metadata as Record<string, unknown>)
        : {}

    const authUserId = await getAuthenticatedUserId().catch(() => null)
    const issuedById =
      typeof body?.issuedById === 'string' && body.issuedById.trim()
        ? body.issuedById.trim()
        : (authUserId ?? existing.issuedById)

    const updated = await prisma.$transaction(async tx => {
      const cert = await tx.trainingCertificate.update({
        where: { id: existing.id },
        data: {
          status: 'ISSUED',
          certificateNumber,
          issuedAt: new Date(),
          issuedById: issuedById ?? null,
          revokedAt: null,
          revokedReason: null,
          revokedById: null,
          metadata: {
            ...existingMetadata,
            verificationUrl,
            ...(typeof body?.adminNotes === 'string'
              ? { adminNotes: body.adminNotes }
              : {})
          }
        },
        include: CERTIFICATE_INCLUDE
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.trainingId,
          action: 'CERTIFICATE_ISSUED',
          description: `Sertifikat ${certificateNumber} diterbitkan untuk ${existing.participant.user.fullName}.`,
          changedById: issuedById ?? null
        }
      })

      return cert
    })

    void Promise.allSettled([
      ActivityLogService.record({
        userId: issuedById ?? authUserId ?? null,
        activity: 'Menerbitkan Sertifikat Pelatihan',
        action: 'approve',
        module: 'CERTIFICATE',
        description: `Sertifikat ${updated.certificateNumber} diterbitkan untuk ${updated.participant.user.fullName} pada "${updated.training.title}".`,
        targetType: 'TrainingCertificate',
        targetId: updated.id,
        targetName: updated.certificateNumber
      }),
      NotificationService.create({
        scope: 'USER',
        userId: updated.participant.userId,
        category: 'CERTIFICATE',
        title: 'Sertifikat Pelatihan Terbit!',
        subtitle: `Selamat ${updated.participant.user.fullName}! Sertifikat "${updated.training.title}" (${updated.certificateNumber}) sudah tersedia dan dapat diunduh.`,
        href: '/participants/certificates',
        avatarIcon: 'tabler-certificate',
        avatarColor: 'success'
      })
    ])

    return NextResponse.json({
      data: mapCertificateRecord(updated)
    })
  } catch (error) {
    console.error('[POST /api/certificates/[id]/issue]', error)
    return NextResponse.json(
      { message: 'Gagal menerbitkan sertifikat.' },
      { status: 500 }
    )
  }
}
