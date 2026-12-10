import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { mapCertificateRecord } from '@/libs/certificate-mapper'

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

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const adminNotes =
      typeof body?.adminNotes === 'string'
        ? body.adminNotes
        : typeof body?.notes === 'string'
          ? body.notes
          : ''

    const existing = await prisma.trainingCertificate.findUnique({
      where: { id }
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

    const updated = await prisma.trainingCertificate.update({
      where: { id: existing.id },
      data: {
        metadata: {
          ...existingMetadata,
          adminNotes
        },
        ...(existing.status === 'REVOKED'
          ? { revokedReason: adminNotes }
          : {})
      },
      include: CERTIFICATE_INCLUDE
    })

    return NextResponse.json({
      data: mapCertificateRecord(updated)
    })
  } catch (error) {
    console.error('[PATCH /api/certificates/[id]]', error)
    return NextResponse.json(
      { message: 'Gagal memperbarui catatan sertifikat.' },
      { status: 500 }
    )
  }
}
