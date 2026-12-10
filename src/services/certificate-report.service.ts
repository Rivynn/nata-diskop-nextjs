import type { PrismaClient } from '@/generated/prisma/client'

export type CertificateReportFilter = {
  trainingId?: string
  certificateStatus?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type CertificateReportRowDTO = {
  no: number
  certificateNumber: string
  participantCode: string
  fullName: string
  institution: string
  trainingTitle: string
  trainingCode: string
  finalScore: string
  gradeLabel: string
  issuedAt: string
  expiresAt: string
  issuedByName: string
  certificateStatus: string
  revokedReason: string
}

export type CertificateReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: CertificateReportRowDTO[]
  totals: {
    totalCertificates: number
    issuedCount: number
    revokedCount: number
    draftCount: number
  }
}

export class CertificateReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'CertificateReportServiceError'
    this.statusCode = statusCode
  }
}

function formatDateId(date: Date | null): string {
  if (!date) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date)
}

function formatScore(val: unknown): string {
  if (val == null || val === '') return '-'
  const num = Number(val)

  if (Number.isNaN(num)) return '-'

  return num.toFixed(1)
}

export async function getCertificateReportContextService(
  prisma: PrismaClient,
  signerUserId?: string | null
) {
  const [settingRow, trainings, signerUser] = await Promise.all([
    prisma.systemGeneralSetting.findUnique({
      where: { key: 'DEFAULT' }
    }),
    prisma.training.findMany({
      where: { deletedAt: null },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, code: true, title: true }
    }),
    signerUserId
      ? prisma.user.findUnique({
        where: { id: signerUserId },
        select: {
          id: true,
          fullName: true,
          nip: true,
          signatures: {
            where: { isActive: true, revokedAt: null },
            orderBy: { version: 'desc' },
            take: 1,
            select: { publicId: true, imageUrl: true }
          }
        }
      })
      : prisma.user.findFirst({
        where: { deletedAt: null, isPrimaryAdmin: true },
        select: {
          id: true,
          fullName: true,
          nip: true,
          signatures: {
            where: { isActive: true, revokedAt: null },
            orderBy: { version: 'desc' },
            take: 1,
            select: { publicId: true, imageUrl: true }
          }
        }
      })
  ])

  const institution = {
    applicationName: settingRow?.applicationName ?? 'Sistem Informasi Pelatihan',
    institutionName: settingRow?.institutionName ?? 'Instansi Penyelenggara Pelatihan',
    email: settingRow?.email ?? '-',
    phoneNumber: settingRow?.phoneNumber ?? '-',
    address: settingRow?.address ?? '-',
    logoUrl: settingRow?.logoUrl ?? null
  }

  const activeSig = signerUser?.signatures?.[0] ?? null
  const signer = signerUser
    ? {
      id: signerUser.id,
      fullName: signerUser.fullName,
      nip: signerUser.nip,
      signaturePublicId: activeSig?.publicId ?? null,
      signatureImageUrl: activeSig?.imageUrl ?? null
    }
    : null

  return { institution, signer, trainings }
}

export async function generateCertificatesReportService(
  prisma: PrismaClient,
  filters: CertificateReportFilter
): Promise<CertificateReportResultDTO> {
  const dateRange =
    filters.dateFrom || filters.dateTo
      ? {
        ...(filters.dateFrom
          ? { gte: new Date(`${filters.dateFrom}T00:00:00`) }
          : {}),
        ...(filters.dateTo
          ? { lte: new Date(`${filters.dateTo}T23:59:59`) }
          : {})
      }
      : undefined

  const keyword = filters.search?.trim()

  const records = await prisma.trainingCertificate.findMany({
    where: {
      ...(filters.trainingId && filters.trainingId !== 'ALL'
        ? { trainingId: filters.trainingId }
        : {}),
      ...(filters.certificateStatus && filters.certificateStatus !== 'ALL'
        ? { status: filters.certificateStatus as never }
        : {}),
      ...(dateRange ? { issuedAt: dateRange } : {}),
      training: {
        deletedAt: null
      },
      ...(keyword
        ? {
          OR: [
            { certificateNumber: { contains: keyword } },
            { revokedReason: { contains: keyword } },
            {
              participant: {
                user: {
                  OR: [
                    { fullName: { contains: keyword } },
                    { nip: { contains: keyword } },
                    {
                      participantProfile: {
                        OR: [
                          { participantCode: { contains: keyword } },
                          { institution: { contains: keyword } },
                          { businessName: { contains: keyword } }
                        ]
                      }
                    }
                  ]
                }
              }
            },
            {
              training: {
                title: { contains: keyword }
              }
            }
          ]
        }
        : {})
    },
    orderBy: [{ issuedAt: 'desc' }, { certificateNumber: 'asc' }, { id: 'desc' }],
    include: {
      training: {
        select: {
          code: true,
          title: true
        }
      },
      participant: {
        select: {
          user: {
            select: {
              fullName: true,
              participantProfile: {
                select: {
                  participantCode: true,
                  institution: true,
                  businessName: true
                }
              }
            }
          }
        }
      },
      assessment: {
        select: {
          finalScore: true,
          gradeLabel: true
        }
      },
      issuedBy: {
        select: {
          fullName: true
        }
      }
    }
  })

  const rows: CertificateReportRowDTO[] = records.map((item, index) => {
    const pProfile = item.participant.user.participantProfile

    return {
      no: index + 1,
      certificateNumber: item.certificateNumber,
      participantCode: pProfile?.participantCode || '-',
      fullName: item.participant.user.fullName,
      institution: pProfile?.institution || pProfile?.businessName || 'Umum',
      trainingTitle: item.training.title,
      trainingCode: item.training.code,
      finalScore: formatScore(item.assessment?.finalScore),
      gradeLabel: item.assessment?.gradeLabel?.trim() || '-',
      issuedAt: formatDateId(item.issuedAt),
      expiresAt: formatDateId(item.expiresAt),
      issuedByName: item.issuedBy?.fullName || '-',
      certificateStatus: item.status,
      revokedReason: item.revokedReason?.trim() || '-'
    }
  })

  const totals = rows.reduce(
    (acc, row) => {
      acc.totalCertificates += 1

      if (row.certificateStatus === 'ISSUED') acc.issuedCount += 1
      else if (row.certificateStatus === 'REVOKED') acc.revokedCount += 1
      else acc.draftCount += 1

      return acc
    },
    {
      totalCertificates: 0,
      issuedCount: 0,
      revokedCount: 0,
      draftCount: 0
    }
  )

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.certificateStatus && filters.certificateStatus !== 'ALL') {
    summaryParts.push(`Status Sertifikat: ${filters.certificateStatus}`)
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Terbit: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN SERTIFIKAT PELATIHAN',
    subtitle: 'Rekapitulasi penerbitan sertifikat peserta, masa berlaku, dan status keabsahan',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Sertifikat',
    rows,
    totals
  }
}
