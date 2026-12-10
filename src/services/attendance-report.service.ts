import type { PrismaClient } from '@/generated/prisma/client'

export type AttendanceReportFilter = {
  trainingId?: string
  sessionId?: string
  attendanceStatus?: string
  dateFrom?: string
  dateTo?: string
  search?: string
}

export type AttendanceReportRowDTO = {
  no: number
  sessionDate: string
  sessionLabel: string
  trainingTitle: string
  trainingCode: string
  participantCode: string
  fullName: string
  checkInTime: string
  attendanceStatus: string
  notes: string
}

export type AttendanceReportResultDTO = {
  title: string
  subtitle: string
  filterSummary: string
  rows: AttendanceReportRowDTO[]
  totals: {
    totalRecords: number
    presentCount: number
    lateCount: number
    excusedCount: number
    absentCount: number
  }
}

export class AttendanceReportServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'AttendanceReportServiceError'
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

function formatTimeId(date: Date | null): string {
  if (!date) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export async function getAttendanceReportContextService(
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
    prisma.trainingSession.findMany({
      where: {
        training: { deletedAt: null }
      },
      orderBy: [{ sessionDate: 'desc' }, { sessionNumber: 'asc' }],
      select: {
        id: true,
        trainingId: true,
        sessionNumber: true,
        title: true,
        sessionDate: true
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
    label: `Sesi ${s.sessionNumber} - ${s.title} (${formatDateId(s.sessionDate)})`
  }))

  return { institution, signer, trainings, sessions: formattedSessions }
}

export async function generateAttendancesReportService(
  prisma: PrismaClient,
  filters: AttendanceReportFilter
): Promise<AttendanceReportResultDTO> {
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

  const records = await prisma.sessionAttendance.findMany({
    where: {
      ...(filters.attendanceStatus && filters.attendanceStatus !== 'ALL'
        ? { status: filters.attendanceStatus as never }
        : {}),
      ...(filters.sessionId && filters.sessionId !== 'ALL'
        ? { sessionId: filters.sessionId }
        : {}),
      session: {
        ...(filters.trainingId && filters.trainingId !== 'ALL'
          ? { trainingId: filters.trainingId }
          : {}),
        ...(dateRange ? { sessionDate: dateRange } : {}),
        training: {
          deletedAt: null
        }
      },
      ...(keyword
        ? {
          OR: [
            { notes: { contains: keyword } },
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
              session: {
                OR: [
                  { title: { contains: keyword } },
                  {
                    training: {
                      title: { contains: keyword }
                    }
                  }
                ]
              }
            }
          ]
        }
        : {})
    },
    orderBy: [
      { session: { sessionDate: 'desc' } },
      { session: { sessionNumber: 'asc' } },
      { id: 'desc' }
    ],
    include: {
      session: {
        select: {
          sessionNumber: true,
          title: true,
          sessionDate: true,
          training: {
            select: {
              code: true,
              title: true
            }
          }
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

  const rows: AttendanceReportRowDTO[] = records.map((item, index) => ({
    no: index + 1,
    sessionDate: formatDateId(item.session.sessionDate),
    sessionLabel: `Sesi ${item.session.sessionNumber}: ${item.session.title}`,
    trainingTitle: item.session.training.title,
    trainingCode: item.session.training.code,
    participantCode: item.participant.user.participantProfile?.participantCode || '-',
    fullName: item.participant.user.fullName,
    checkInTime: formatTimeId(item.checkInAt),
    attendanceStatus: item.status,
    notes: item.notes?.trim() || '-'
  }))

  const totals = rows.reduce(
    (acc, row) => {
      acc.totalRecords += 1

      if (row.attendanceStatus === 'PRESENT') acc.presentCount += 1
      else if (row.attendanceStatus === 'LATE') acc.lateCount += 1
      else if (row.attendanceStatus === 'EXCUSED') acc.excusedCount += 1
      else acc.absentCount += 1

      return acc
    },
    {
      totalRecords: 0,
      presentCount: 0,
      lateCount: 0,
      excusedCount: 0,
      absentCount: 0
    }
  )

  const summaryParts: string[] = []

  if (filters.trainingId && filters.trainingId !== 'ALL') {
    const matchedTitle = rows[0]?.trainingTitle
    summaryParts.push(
      matchedTitle ? `Pelatihan: ${matchedTitle}` : `ID Pelatihan: ${filters.trainingId}`
    )
  }

  if (filters.sessionId && filters.sessionId !== 'ALL') {
    const matchedSession = rows[0]?.sessionLabel
    summaryParts.push(
      matchedSession ? `Sesi: ${matchedSession}` : `ID Sesi: ${filters.sessionId}`
    )
  }

  if (filters.attendanceStatus && filters.attendanceStatus !== 'ALL') {
    summaryParts.push(`Status: ${filters.attendanceStatus}`)
  }

  if (filters.dateFrom || filters.dateTo) {
    summaryParts.push(
      `Tanggal Sesi: ${filters.dateFrom || 'Awal'} s/d ${filters.dateTo || 'Sekarang'}`
    )
  }

  if (keyword) {
    summaryParts.push(`Pencarian: "${keyword}"`)
  }

  return {
    title: 'LAPORAN KEHADIRAN PESERTA PELATIHAN',
    subtitle: 'Rekapitulasi presensi per sesi pelatihan, waktu check-in, status, dan catatan',
    filterSummary: summaryParts.length > 0 ? summaryParts.join(' | ') : 'Semua Kehadiran',
    rows,
    totals
  }
}
