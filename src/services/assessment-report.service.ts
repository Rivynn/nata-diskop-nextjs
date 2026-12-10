import type { PrismaClient } from '@/generated/prisma/client'

export type AssessmentReportFilter = {
  trainingId?: string
  passStatus?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type AssessmentReportRowDTO = {
  no: number
  participantCode: string
  fullName: string
  institution: string
  trainingTitle: string
  trainingCode: string
  attendanceScore: string
  taskScore: string
  examScore: string
  practiceScore: string
  finalScoreNumeric: number
  finalScore: string
  gradeLabel: string
  passStatus: 'LULUS' | 'TIDAK LULUS'
  gradedAt: string
  feedback: string
}

export type AssessmentReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: AssessmentReportRowDTO[]
  totals: {
    totalAssessed: number
    passedCount: number
    failedCount: number
    averageFinalScore: string
  }
}

export class AssessmentReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'AssessmentReportServiceError'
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

export async function getAssessmentReportContextService(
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

export async function generateAssessmentsReportService(
  prisma: PrismaClient,
  filters: AssessmentReportFilter
): Promise<AssessmentReportResultDTO> {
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

  const passFilter =
    filters.passStatus === 'PASSED'
      ? { isPassed: true }
      : filters.passStatus === 'FAILED'
        ? { isPassed: false }
        : {}

  const keyword = filters.search?.trim()

  const records = await prisma.trainingAssessment.findMany({
    where: {
      ...(filters.trainingId && filters.trainingId !== 'ALL'
        ? { trainingId: filters.trainingId }
        : {}),
      ...passFilter,
      ...(dateRange ? { gradedAt: dateRange } : {}),
      training: {
        deletedAt: null
      },
      ...(keyword
        ? {
          OR: [
            { gradeLabel: { contains: keyword } },
            { feedback: { contains: keyword } },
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
    orderBy: [{ gradedAt: 'desc' }, { finalScore: 'desc' }, { id: 'desc' }],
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
      }
    }
  })

  const rows: AssessmentReportRowDTO[] = records.map((item, index) => {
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
      attendanceScore: formatScore(item.attendanceScore),
      taskScore: formatScore(item.taskScore),
      examScore: formatScore(item.examScore),
      practiceScore: formatScore(item.practiceScore),
      finalScoreNumeric: safeFinal,
      finalScore: safeFinal.toFixed(1),
      gradeLabel: item.gradeLabel?.trim() || '-',
      passStatus: item.isPassed ? 'LULUS' : 'TIDAK LULUS',
      gradedAt: formatDateId(item.gradedAt),
      feedback: item.feedback?.trim() || '-'
    }
  })

  const totalAssessed = rows.length
  const passedCount = rows.filter(r => r.passStatus === 'LULUS').length
  const failedCount = totalAssessed - passedCount
  const sumFinal = rows.reduce((acc, r) => acc + r.finalScoreNumeric, 0)
  const averageFinalScore =
    totalAssessed > 0 ? (sumFinal / totalAssessed).toFixed(1) : '0.0'

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.passStatus && filters.passStatus !== 'ALL') {
    summaryParts.push(
      `Hasil: ${filters.passStatus === 'PASSED' ? 'LULUS' : 'TIDAK LULUS'}`
    )
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Penilaian: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN PENILAIAN PESERTA PELATIHAN',
    subtitle: 'Rekapitulasi nilai kehadiran, tugas, ujian, praktik, nilai akhir, dan predikat',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Penilaian',
    rows,
    totals: {
      totalAssessed,
      passedCount,
      failedCount,
      averageFinalScore
    }
  }
}
