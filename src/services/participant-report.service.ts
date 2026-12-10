import type { PrismaClient } from '@/generated/prisma/client'

export type ParticipantReportFilter = {
  trainingId?: string
  attendanceStatus?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type ParticipantReportRowDTO = {
  no: number
  participantCode: string
  fullName: string
  identityNumber: string
  phone: string
  institution: string
  trainingTitle: string
  trainingCode: string
  attendanceStatus: string
  joinedAt: string
}

export type ParticipantReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: ParticipantReportRowDTO[]
  totals: {
    totalParticipants: number
    registeredCount: number
    attendedCount: number
    completedCount: number
    absentOrCancelledCount: number
  }
}

export class ParticipantReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'ParticipantReportServiceError'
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

export async function getParticipantReportContextService(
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

export async function generateParticipantsReportService(
  prisma: PrismaClient,
  filters: ParticipantReportFilter
): Promise<ParticipantReportResultDTO> {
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

  const records = await prisma.trainingParticipant.findMany({
    where: {
      ...(filters.trainingId && filters.trainingId !== 'ALL'
        ? { trainingId: filters.trainingId }
        : {}),
      ...(filters.attendanceStatus && filters.attendanceStatus !== 'ALL'
        ? { attendanceStatus: filters.attendanceStatus as never }
        : {}),
      ...(dateRange ? { joinedAt: dateRange } : {}),
      training: {
        deletedAt: null
      },
      ...(keyword
        ? {
          OR: [
            {
              user: {
                fullName: { contains: keyword }
              }
            },
            {
              user: {
                email: { contains: keyword }
              }
            },
            {
              user: {
                nip: { contains: keyword }
              }
            },
            {
              user: {
                participantProfile: {
                  OR: [
                    { participantCode: { contains: keyword } },
                    { institution: { contains: keyword } },
                    { businessName: { contains: keyword } }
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
    orderBy: [{ joinedAt: 'desc' }, { id: 'desc' }],
    include: {
      training: {
        select: {
          code: true,
          title: true
        }
      },
      user: {
        select: {
          fullName: true,
          nip: true,
          profile: {
            select: {
              nik: true,
              phone: true
            }
          },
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
  })

  const rows: ParticipantReportRowDTO[] = records.map((item, index) => {
    const pProfile = item.user.participantProfile
    const baseProfile = item.user.profile

    return {
      no: index + 1,
      participantCode: pProfile?.participantCode || '-',
      fullName: item.user.fullName,
      identityNumber: baseProfile?.nik || item.user.nip || '-',
      phone: baseProfile?.phone || '-',
      institution: pProfile?.institution || pProfile?.businessName || 'Umum',
      trainingTitle: item.training.title,
      trainingCode: item.training.code,
      attendanceStatus: item.attendanceStatus,
      joinedAt: formatDateId(item.joinedAt)
    }
  })

  const totals = rows.reduce(
    (acc, row) => {
      acc.totalParticipants += 1

      if (row.attendanceStatus === 'REGISTERED') acc.registeredCount += 1
      else if (row.attendanceStatus === 'ATTENDED') acc.attendedCount += 1
      else if (row.attendanceStatus === 'COMPLETED') acc.completedCount += 1
      else acc.absentOrCancelledCount += 1

      return acc
    },
    {
      totalParticipants: 0,
      registeredCount: 0,
      attendedCount: 0,
      completedCount: 0,
      absentOrCancelledCount: 0
    }
  )

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.attendanceStatus && filters.attendanceStatus !== 'ALL') {
    summaryParts.push(`Status: ${filters.attendanceStatus}`)
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Gabung: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN DATA PESERTA PELATIHAN',
    subtitle: 'Daftar peserta pelatihan, asal instansi/usaha, jadwal bergabung, dan status',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Peserta',
    rows,
    totals
  }
}
