import type { PrismaClient } from '@/generated/prisma/client'

export type ReportType = 'trainings'

export type TrainingReportFilter = {
  categoryId?: number
  status?: string
  method?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type InstitutionHeaderDTO = {
  applicationName: string
  institutionName: string
  email: string
  phoneNumber: string
  address: string
  logoUrl: string | null
}

export type SignerDTO = {
  id: string
  fullName: string
  nip: string | null
  signaturePublicId: string | null
  signatureImageUrl: string | null
}

export type TrainingReportRowDTO = {
  no: number
  code: string
  title: string
  batchLabel: string
  category: string
  method: string
  status: string
  startDate: string
  endDate: string
  quota: number
  registrations: number
  participants: number
  instructors: string
}

export type TrainingReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  columns: {
    key: keyof TrainingReportRowDTO
    label: string
    align?: 'left' | 'right' | 'center'
  }[]
  rows: TrainingReportRowDTO[]
  totals: {
    totalTrainings: number
    totalQuota: number
    totalRegistrations: number
    totalParticipants: number
  }
}

export class ReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'ReportServiceError'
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

export async function getTrainingReportContextService(
  prisma: PrismaClient,
  signerUserId?: string | null
): Promise<{
  institution: InstitutionHeaderDTO
  signer: SignerDTO | null
  categories: { id: number; name: string }[]
}> {
  const [settingRow, categories, signerUser] = await Promise.all([
    prisma.systemGeneralSetting.findUnique({
      where: { key: 'DEFAULT' }
    }),
    prisma.trainingCategory.findMany({
      where: { deletedAt: null, isActive: true },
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

  const institution: InstitutionHeaderDTO = {
    applicationName: settingRow?.applicationName ?? 'Sistem Informasi Pelatihan',
    institutionName: settingRow?.institutionName ?? 'Instansi Penyelenggara Pelatihan',
    email: settingRow?.email ?? '-',
    phoneNumber: settingRow?.phoneNumber ?? '-',
    address: settingRow?.address ?? '-',
    logoUrl: settingRow?.logoUrl ?? null
  }

  const activeSig = signerUser?.signatures?.[0] ?? null
  const signer: SignerDTO | null = signerUser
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

export async function generateTrainingsReportService(
  prisma: PrismaClient,
  filters: TrainingReportFilter
): Promise<TrainingReportResultDTO> {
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
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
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
            { title: { contains: keyword } },
            { code: { contains: keyword } },
            { batchLabel: { contains: keyword } }
          ]
        }
        : {})
    },
    orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      category: { select: { name: true } },
      instructors: {
        orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
        include: {
          trainerProfile: {
            include: {
              user: { select: { fullName: true } }
            }
          }
        }
      },
      _count: {
        select: {
          registrations: true,
          participants: true
        }
      }
    }
  })

  const rows: TrainingReportRowDTO[] = trainings.map((t, index) => {
    const instructorNames = t.instructors
      .map(ins => ins.trainerProfile.user.fullName)
      .filter(Boolean)

    return {
      no: index + 1,
      code: t.code,
      title: t.title,
      batchLabel: t.batchLabel || '-',
      category: t.category?.name ?? '-',
      method: t.method,
      status: t.status,
      startDate: formatDateId(t.startDate),
      endDate: formatDateId(t.endDate),
      quota: t.quota,
      registrations: t._count.registrations,
      participants: t._count.participants,
      instructors: instructorNames.length > 0 ? instructorNames.join(', ') : '-'
    }
  })

  const totals = rows.reduce(
    (acc, row) => ({
      totalTrainings: acc.totalTrainings + 1,
      totalQuota: acc.totalQuota + row.quota,
      totalRegistrations: acc.totalRegistrations + row.registrations,
      totalParticipants: acc.totalParticipants + row.participants
    }),
    {
      totalTrainings: 0,
      totalQuota: 0,
      totalRegistrations: 0,
      totalParticipants: 0
    }
  )

  const summaryParts: string[] = []

  if (filters.status && filters.status !== 'ALL') {
    summaryParts.push(`Status: ${filters.status}`)
  }

  if (filters.method && filters.method !== 'ALL') {
    summaryParts.push(`Metode: ${filters.method}`)
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Periode: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN DATA PELATIHAN',
    subtitle: 'Rekapitulasi jadwal, metode, status, kuota, dan jumlah peserta pelatihan',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Data',
    columns: [
      { key: 'no', label: 'No', align: 'center' },
      { key: 'code', label: 'Kode' },
      { key: 'title', label: 'Nama Pelatihan' },
      { key: 'category', label: 'Kategori' },
      { key: 'method', label: 'Metode' },
      { key: 'status', label: 'Status' },
      { key: 'startDate', label: 'Mulai', align: 'center' },
      { key: 'endDate', label: 'Selesai', align: 'center' },
      { key: 'quota', label: 'Kuota', align: 'right' },
      { key: 'registrations', label: 'Pendaftar', align: 'right' },
      { key: 'participants', label: 'Peserta', align: 'right' },
      { key: 'instructors', label: 'Pelatih' }
    ],
    rows,
    totals
  }
}
