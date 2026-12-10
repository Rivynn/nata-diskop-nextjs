import type { PrismaClient } from '@/generated/prisma/client'

export type GraduationReportFilter = {
  trainingId?: string
  graduationStatus?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type GraduationReportRowDTO = {
  no: number
  participantCode: string
  fullName: string
  institution: string
  trainingTitle: string
  trainingCode: string
  finalScoreNumeric: number
  finalScore: string
  gradeLabel: string
  graduationStatus: 'LULUS' | 'TIDAK LULUS'
  certificateNumber: string
  gradedAt: string
}

export type GraduationReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: GraduationReportRowDTO[]
  totals: {
    totalEvaluated: number
    graduatedCount: number
    notGraduatedCount: number
    graduationRate: string
  }
}

export class GraduationReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'GraduationReportServiceError'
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

export async function getGraduationReportContextService(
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

export async function generateGraduationsReportService(
  prisma: PrismaClient,
  filters: GraduationReportFilter
): Promise<GraduationReportResultDTO> {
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

  const graduationFilter =
    filters.graduationStatus === 'PASSED'
      ? { isPassed: true }
      : filters.graduationStatus === 'FAILED'
        ? { isPassed: false }
        : {}

  const keyword = filters.search?.trim()

  const records = await prisma.trainingAssessment.findMany({
    where: {
      ...(filters.trainingId && filters.trainingId !== 'ALL'
        ? { trainingId: filters.trainingId }
        : {}),
      ...graduationFilter,
      ...(dateRange ? { gradedAt: dateRange } : {}),
      training: {
        deletedAt: null
      },
      ...(keyword
        ? {
          OR: [
            { gradeLabel: { contains: keyword } },
            {
              certificate: {
                certificateNumber: { contains: keyword }
              }
            },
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
    orderBy: [
      { isPassed: 'desc' },
      { finalScore: 'desc' },
      { gradedAt: 'desc' },
      { id: 'desc' }
    ],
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
      certificate: {
        select: {
          certificateNumber: true,
          status: true
        }
      }
    }
  })

  const rows: GraduationReportRowDTO[] = records.map((item, index) => {
    const pProfile = item.participant.user.participantProfile
    const finalNum = Number(item.finalScore ?? 0)
    const safeFinal = Number.isNaN(finalNum) ? 0 : finalNum

    return {
      no: index + 1,
      participantCode: pProfile?.participantCode || '-',
      fullName: item.participant.user.fullName,
      institution: pProfile?.institution || pProfile?.businessName || 'Umum',
      trainingTitle: item.training.title,
      trainingCode: item.training.code,
      finalScoreNumeric: safeFinal,
      finalScore: safeFinal.toFixed(1),
      gradeLabel: item.gradeLabel?.trim() || '-',
      graduationStatus: item.isPassed ? 'LULUS' : 'TIDAK LULUS',
      certificateNumber: item.certificate?.certificateNumber || '-',
      gradedAt: formatDateId(item.gradedAt)
    }
  })

  const totalEvaluated = rows.length
  const graduatedCount = rows.filter(r => r.graduationStatus === 'LULUS').length
  const notGraduatedCount = totalEvaluated - graduatedCount
  const graduationRate =
    totalEvaluated > 0
      ? `${((graduatedCount / totalEvaluated) * 100).toFixed(1)}%`
      : '0.0%'

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.graduationStatus && filters.graduationStatus !== 'ALL') {
    summaryParts.push(
      `Kelulusan: ${filters.graduationStatus === 'PASSED' ? 'LULUS' : 'TIDAK LULUS'}`
    )
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Penetapan: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN KELULUSAN PESERTA PELATIHAN',
    subtitle: 'Rekapitulasi penetapan kelulusan, nilai akhir, predikat, dan nomor sertifikat',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Kelulusan',
    rows,
    totals: {
      totalEvaluated,
      graduatedCount,
      notGraduatedCount,
      graduationRate
    }
  }
}
