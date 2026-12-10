import type { PrismaClient } from '@/generated/prisma/client'

export type PostTrainingReportFilter = {
  trainingId?: string
  sessionId?: string
  employmentStatus?: string
  hasObstacle?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type PostTrainingReportRowDTO = {
  no: number
  participantCode: string
  fullName: string
  trainingTitle: string
  trainingCode: string
  sessionTitle: string
  employmentStatus: string
  companyName: string
  jobTitle: string
  workLocation: string
  hasObstacleLabel: string
  obstacleCategory: string
  submittedAt: string
}

export type PostTrainingReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: PostTrainingReportRowDTO[]
  totals: {
    totalResponses: number
    employedCount: number
    selfEmployedCount: number
    obstacleCount: number
    employmentRate: string
  }
}

export class PostTrainingReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'PostTrainingReportServiceError'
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

export async function getPostTrainingReportContextService(
  prisma: PrismaClient,
  signerUserId?: string | null
) {
  const [settingRow, trainings, sessions, signerUser] = await Promise.all([
    prisma.systemGeneralSetting.findUnique({
      where: { key: 'DEFAULT' }
    }),
    prisma.training.findMany({
      where: { deletedAt: null },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, code: true, title: true }
    }),
    prisma.postTrainingSession.findMany({
      where: {
        training: { deletedAt: null }
      },
      orderBy: [{ createdAt: 'desc' }],
      select: {
        id: true,
        trainingId: true,
        code: true,
        title: true
      }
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

  const formattedSessions = sessions.map(s => ({
    id: s.id,
    trainingId: s.trainingId,
    label: `${s.code} - ${s.title}`
  }))

  return { institution, signer, trainings, sessions: formattedSessions }
}

export async function generatePostTrainingReportService(
  prisma: PrismaClient,
  filters: PostTrainingReportFilter
): Promise<PostTrainingReportResultDTO> {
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

  const obstacleFilter =
    filters.hasObstacle === 'YES'
      ? { hasObstacle: true }
      : filters.hasObstacle === 'NO'
        ? { hasObstacle: false }
        : {}

  const keyword = filters.search?.trim()

  const records = await prisma.postTrainingResponse.findMany({
    where: {
      ...(filters.trainingId && filters.trainingId !== 'ALL'
        ? { trainingId: filters.trainingId }
        : {}),
      ...(filters.sessionId && filters.sessionId !== 'ALL'
        ? { sessionId: filters.sessionId }
        : {}),
      ...(filters.employmentStatus && filters.employmentStatus !== 'ALL'
        ? { employmentStatus: filters.employmentStatus as never }
        : {}),
      ...obstacleFilter,
      ...(dateRange ? { submittedAt: dateRange } : {}),
      training: {
        deletedAt: null
      },
      ...(keyword
        ? {
          OR: [
            { companyName: { contains: keyword } },
            { jobTitle: { contains: keyword } },
            { workSector: { contains: keyword } },
            { workLocation: { contains: keyword } },
            { obstacleCategory: { contains: keyword } },
            {
              participant: {
                user: {
                  OR: [
                    { fullName: { contains: keyword } },
                    { nip: { contains: keyword } },
                    {
                      participantProfile: {
                        participantCode: { contains: keyword }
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
            },
            {
              session: {
                title: { contains: keyword }
              }
            }
          ]
        }
        : {})
    },
    orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
    include: {
      training: {
        select: {
          code: true,
          title: true
        }
      },
      session: {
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
                  participantCode: true
                }
              }
            }
          }
        }
      }
    }
  })

  const rows: PostTrainingReportRowDTO[] = records.map((item, index) => {
    const pProfile = item.participant.user.participantProfile

    return {
      no: index + 1,
      participantCode: pProfile?.participantCode || '-',
      fullName: item.participant.user.fullName,
      trainingTitle: item.training.title,
      trainingCode: item.training.code,
      sessionTitle: item.session.title,
      employmentStatus: item.employmentStatus,
      companyName: item.companyName?.trim() || '-',
      jobTitle: item.jobTitle?.trim() || '-',
      workLocation: item.workLocation?.trim() || '-',
      hasObstacleLabel: item.hasObstacle ? 'ADA KENDALA' : 'TIDAK ADA',
      obstacleCategory: item.obstacleCategory?.trim() || '-',
      submittedAt: formatDateId(item.submittedAt)
    }
  })

  const totalResponses = rows.length
  const employedCount = rows.filter(
    r => r.employmentStatus === 'EMPLOYED' || r.employmentStatus === 'SELF_EMPLOYED'
  ).length
  const selfEmployedCount = rows.filter(
    r => r.employmentStatus === 'SELF_EMPLOYED'
  ).length
  const obstacleCount = rows.filter(
    r => r.hasObstacleLabel === 'ADA KENDALA'
  ).length

  const employmentRate =
    totalResponses > 0
      ? `${((employedCount / totalResponses) * 100).toFixed(1)}%`
      : '0.0%'

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.sessionId && filters.sessionId !== 'ALL') {
    const matchedSession = rows[0]?.sessionTitle
    summaryParts.push(
      matchedSession ? `Sesi: ${matchedSession}` : `ID Sesi: ${filters.sessionId}`
    )
  }

  if (filters.employmentStatus && filters.employmentStatus !== 'ALL') {
    summaryParts.push(`Status Kerja: ${filters.employmentStatus}`)
  }

  if (filters.hasObstacle && filters.hasObstacle !== 'ALL') {
    summaryParts.push(
      `Kendala: ${filters.hasObstacle === 'YES' ? 'ADA KENDALA' : 'TIDAK ADA'}`
    )
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Isi: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN PASCA PELATIHAN (TRACER STUDY)',
    subtitle: 'Rekapitulasi status kerja/usaha alumni, instansi/usaha, lokasi, dan kendala pasca pelatihan',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Respons Pasca Pelatihan',
    rows,
    totals: {
      totalResponses,
      employedCount,
      selfEmployedCount,
      obstacleCount,
      employmentRate
    }
  }
}
