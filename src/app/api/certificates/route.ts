import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/libs/prisma'
import { calculateCertificateStats } from '@/services/certificate.service'
import { mapCertificateRecord } from '@/libs/certificate-mapper'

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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl
    const statusParam = searchParams.get('status')
    const trainingIdParam = searchParams.get('trainingId')
    const issuedByParam = searchParams.get('issuedBy')
    const searchParam = searchParams.get('search')?.trim().toLowerCase()

    const rawRecords = await prisma.trainingCertificate.findMany({
      where: {
        training: {
          deletedAt: null
        }
      },
      include: CERTIFICATE_INCLUDE,
      orderBy: { updatedAt: 'desc' }
    })

    const allMapped = rawRecords.map(mapCertificateRecord)
    const stats = calculateCertificateStats(allMapped)

    let filtered = allMapped

    if (statusParam && statusParam !== 'all') {
      filtered = filtered.filter(item => item.status === statusParam)
    }

    if (trainingIdParam && trainingIdParam !== 'all') {
      filtered = filtered.filter(
        item => item.training.trainingId === trainingIdParam
      )
    }

    if (issuedByParam && issuedByParam !== 'all') {
      filtered = filtered.filter(item => item.issuedBy === issuedByParam)
    }

    if (searchParam) {
      filtered = filtered.filter(item => {
        const haystack = [
          item.participant.fullName,
          item.participant.email,
          item.participant.institution,
          item.participant.participantCode,
          item.certificateNumber,
          item.training.trainingName,
          item.training.trainingBatch,
          item.issuedBy
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        return haystack.includes(searchParam)
      })
    }

    return NextResponse.json({
      data: {
        items: filtered,
        stats
      }
    })
  } catch (error) {
    console.error('[GET /api/certificates]', error)
    return NextResponse.json(
      { message: 'Gagal mengambil data sertifikat dari database.' },
      { status: 500 }
    )
  }
}
