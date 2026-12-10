import type { PrismaClient } from '@/generated/prisma/client'

export type RegistrationReportFilter = {
  trainingId?: string
  registrationStatus?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type RegistrationReportRowDTO = {
  no: number
  registrationCode: string
  fullName: string
  contact: string
  institution: string
  trainingTitle: string
  trainingCode: string
  registeredAt: string
  reviewedAt: string
  reviewedByName: string
  docsCount: number
  registrationStatus: string
}

export type RegistrationReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: RegistrationReportRowDTO[]
  totals: {
    totalRegistrations: number
    pendingCount: number
    approvedCount: number
    rejectedCount: number
    waitlistedOrCancelledCount: number
  }
}

export class RegistrationReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'RegistrationReportServiceError'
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

export async function getRegistrationReportContextService(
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

export async function generateRegistrationsReportService(
  prisma: PrismaClient,
  filters: RegistrationReportFilter
): Promise<RegistrationReportResultDTO> {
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

  const records = await prisma.trainingRegistration.findMany({
    where: {
      ...(filters.trainingId && filters.trainingId !== 'ALL'
        ? { trainingId: filters.trainingId }
        : {}),
      ...(filters.registrationStatus && filters.registrationStatus !== 'ALL'
        ? { registrationStatus: filters.registrationStatus as never }
        : {}),
      ...(dateRange ? { registeredAt: dateRange } : {}),
      training: {
        deletedAt: null
      },
      ...(keyword
        ? {
          OR: [
            { registrationCode: { contains: keyword } },
            { reviewedByName: { contains: keyword } },
            {
              user: {
                OR: [
                  { fullName: { contains: keyword } },
                  { email: { contains: keyword } },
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
    orderBy: [{ registeredAt: 'desc' }, { id: 'desc' }],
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
          email: true,
          profile: {
            select: {
              phone: true
            }
          },
          participantProfile: {
            select: {
              institution: true,
              businessName: true
            }
          }
        }
      },
      _count: {
        select: {
          documents: true
        }
      }
    }
  })

  const rows: RegistrationReportRowDTO[] = records.map((item, index) => {
    const pProfile = item.user.participantProfile

    return {
      no: index + 1,
      registrationCode: item.registrationCode,
      fullName: item.user.fullName,
      contact: item.user.profile?.phone || item.user.email || '-',
      institution: pProfile?.institution || pProfile?.businessName || 'Umum',
      trainingTitle: item.training.title,
      trainingCode: item.training.code,
      registeredAt: formatDateId(item.registeredAt),
      reviewedAt: formatDateId(item.reviewedAt),
      reviewedByName: item.reviewedByName || '-',
      docsCount: item._count.documents,
      registrationStatus: item.registrationStatus
    }
  })

  const totals = rows.reduce(
    (acc, row) => {
      acc.totalRegistrations += 1

      if (row.registrationStatus === 'PENDING') acc.pendingCount += 1
      else if (row.registrationStatus === 'APPROVED') acc.approvedCount += 1
      else if (row.registrationStatus === 'REJECTED') acc.rejectedCount += 1
      else acc.waitlistedOrCancelledCount += 1

      return acc
    },
    {
      totalRegistrations: 0,
      pendingCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
      waitlistedOrCancelledCount: 0
    }
  )

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.registrationStatus && filters.registrationStatus !== 'ALL') {
    summaryParts.push(`Status: ${filters.registrationStatus}`)
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Daftar: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN PENDAFTARAN PELATIHAN',
    subtitle: 'Rekapitulasi pendaftaran peserta, verifikasi berkas, dan status seleksi',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Pendaftaran',
    rows,
    totals
  }
}
