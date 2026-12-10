import type { PrismaClient } from '@/generated/prisma/client'

export type RecapReportFilter = {
  categoryId?: string
  status?: string
  method?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type RecapReportRowDTO = {
  no: number
  trainingCode: string
  trainingTitle: string
  categoryName: string
  method: string
  status: string
  scheduleRange: string
  quota: number
  registrationsCount: number
  participantsCount: number
  sessionsCount: number
  passedCount: number
  averageScoreNumeric: number
  averageScore: string
  certificatesIssuedCount: number
  employedAlumniCount: number
}

export type RecapReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: RecapReportRowDTO[]
  totals: {
    totalTrainings: number
    totalRegistrations: number
    totalParticipants: number
    totalPassed: number
    totalCertificates: number
    totalEmployedAlumni: number
    overallAverageScore: string
  }
}

export class RecapReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'RecapReportServiceError'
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

export async function getRecapReportContextService(
  prisma: PrismaClient,
  signerUserId?: string | null
) {
  const [settingRow, categories, signerUser] = await Promise.all([
    prisma.systemGeneralSetting.findUnique({
      where: { key: 'DEFAULT' }
    }),
    prisma.trainingCategory.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true }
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

  return { institution, signer, categories }
}

export async function generateRecapReportService(
  prisma: PrismaClient,
  filters: RecapReportFilter
): Promise<RecapReportResultDTO> {
  const parsedCategoryId =
    filters.categoryId && filters.categoryId !== 'ALL'
      ? Number(filters.categoryId)
      : undefined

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

  const trainings = await prisma.training.findMany({
    where: {
      deletedAt: null,
      ...(parsedCategoryId && !Number.isNaN(parsedCategoryId)
        ? { categoryId: parsedCategoryId }
        : {}),
      ...(filters.status && filters.status !== 'ALL'
        ? { status: filters.status as never }
        : {}),
      ...(filters.method && filters.method !== 'ALL'
        ? { method: filters.method as never }
        : {}),
      ...(dateRange ? { startDate: dateRange } : {}),
      ...(keyword
        ? {
          OR: [
            { code: { contains: keyword } },
            { title: { contains: keyword } },
            { batchLabel: { contains: keyword } },
            { category: { name: { contains: keyword } } },
            { vendor: { companyName: { contains: keyword } } }
          ]
        }
        : {})
    },
    orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      category: {
        select: { name: true }
      },
      _count: {
        select: {
          registrations: true,
          participants: true,
          sessions: true
        }
      },
      assessments: {
        select: {
          finalScore: true,
          isPassed: true
        }
      },
      certificates: {
        where: { status: 'ISSUED' },
        select: { id: true }
      },
      postTrainingResponses: {
        where: { isEmployed: true },
        select: { id: true }
      }
    }
  })

  let allScoresSum = 0
  let allScoresCount = 0

  const rows: RecapReportRowDTO[] = trainings.map((item, index) => {
    const validScores = item.assessments
      .map(a => (a.finalScore != null ? Number(a.finalScore) : null))
      .filter((n): n is number => n !== null && !Number.isNaN(n))

    const sumScore = validScores.reduce((acc, val) => acc + val, 0)
    const avgNumeric = validScores.length > 0 ? sumScore / validScores.length : 0

    allScoresSum += sumScore
    allScoresCount += validScores.length

    const passedCount = item.assessments.filter(a => a.isPassed).length
    const startStr = formatDateId(item.startDate)
    const endStr = formatDateId(item.endDate)

    return {
      no: index + 1,
      trainingCode: item.code,
      trainingTitle: item.batchLabel
        ? `${item.title} (${item.batchLabel})`
        : item.title,
      categoryName: item.category?.name || 'Umum',
      method: item.method,
      status: item.status,
      scheduleRange:
        startStr === '-' && endStr === '-' ? '-' : `${startStr} s/d ${endStr}`,
      quota: item.quota,
      registrationsCount: item._count.registrations,
      participantsCount: item._count.participants,
      sessionsCount: item._count.sessions,
      passedCount,
      averageScoreNumeric: avgNumeric,
      averageScore: validScores.length > 0 ? avgNumeric.toFixed(1) : '-',
      certificatesIssuedCount: item.certificates.length,
      employedAlumniCount: item.postTrainingResponses.length
    }
  })

  const totals = rows.reduce(
    (acc, row) => {
      acc.totalTrainings += 1
      acc.totalRegistrations += row.registrationsCount
      acc.totalParticipants += row.participantsCount
      acc.totalPassed += row.passedCount
      acc.totalCertificates += row.certificatesIssuedCount
      acc.totalEmployedAlumni += row.employedAlumniCount

      return acc
    },
    {
      totalTrainings: 0,
      totalRegistrations: 0,
      totalParticipants: 0,
      totalPassed: 0,
      totalCertificates: 0,
      totalEmployedAlumni: 0,
      overallAverageScore:
        allScoresCount > 0 ? (allScoresSum / allScoresCount).toFixed(1) : '0.0'
    }
  )

  const summaryParts: string[] = []

  if (parsedCategoryId && !Number.isNaN(parsedCategoryId)) {
    const matchedCat = rows[0]?.categoryName
    summaryParts.push(
      matchedCat ? `Kategori: ${matchedCat}` : `ID Kategori: ${parsedCategoryId}`
    )
  }

  if (filters.status && filters.status !== 'ALL') {
    summaryParts.push(`Status: ${filters.status}`)
  }

  if (filters.method && filters.method !== 'ALL') {
    summaryParts.push(`Metode: ${filters.method}`)
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Periode Mulai: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN REKAPITULASI PENYELENGGARAAN PELATIHAN',
    subtitle: 'Ringkasan pendaftaran, kepesertaan, kelulusan, sertifikasi, dan serapan alumni per program',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Program Pelatihan',
    rows,
    totals
  }
}
