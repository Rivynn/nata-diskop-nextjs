import { prisma } from '@/libs/prisma'

export type StaffCategoryPeriod = 'month' | 'quarter' | 'year'

export type StaffActionItem = {
  key: string
  title: string
  description: string
  count: number
  icon: string
  color: 'primary' | 'info' | 'success' | 'warning' | 'error' | 'secondary'
  href: string
}

export type StaffCertificateQueueItem = {
  id: string
  certificateNumber: string
  participantName: string
  participantEmail: string
  participantAvatar: string
  trainingTitle: string
  trainingCode: string
  status: 'DRAFT' | 'ISSUED' | 'REVOKED'
  statusLabel: string
  statusColor: 'warning' | 'success' | 'error'
  issuedAt: string
}

export type StaffRecentRegistrationItem = {
  id: string
  name: string
  email: string
  training: string
  date: string
  status: 'Diterima' | 'Ditolak' | 'Menunggu'
  statusColor: 'success' | 'error' | 'warning'
  avatar: string
}

export type StaffDashboardPayload = {
  staff: {
    fullName: string
    department: string | null
    position: string | null
  }
  overview: {
    summary: {
      totalTrainings: number
      activeTrainings: number
      registeredParticipants: number
      pendingParticipants: number
      pendingRegistrations: number
      issuedCertificates: number
      draftCertificates: number
      passedReadyCertificates: number
      growth: {
        participants: number
        registrations: number
        certificates: number
      }
    }
    trainingStatus: {
      total: number
      growth: number
      breakdown: Array<{
        label: string
        value: number
        percentage: number
      }>
    }
    participantStatus: Array<{
      title: string
      participants: number
      progress: number
      color: 'primary' | 'success' | 'warning' | 'info'
    }>
  }
  categories: {
    period: StaffCategoryPeriod
    labels: string[]
    series: number[]
    leftColumn: Array<{
      title: string
      value: number
      count: number
      colorClass: string
    }>
    rightColumn: Array<{
      title: string
      value: number
      count: number
      colorClass: string
    }>
  }
  actionItems: StaffActionItem[]
  recentRegistrations: StaffRecentRegistrationItem[]
  recentCertificates: StaffCertificateQueueItem[]
}

const CATEGORY_COLORS = [
  'text-primary',
  'text-info',
  'text-success',
  'text-secondary',
  'text-error',
  'text-warning'
]

function getPeriodStartDate(period: StaffCategoryPeriod): Date {
  const now = new Date()
  const start = new Date(now)

  if (period === 'month') {
    start.setMonth(now.getMonth() - 1)
  } else if (period === 'quarter') {
    start.setMonth(now.getMonth() - 3)
  } else {
    start.setFullYear(now.getFullYear() - 1)
  }

  return start
}

function calcGrowthPercent(currentCount: number, previousCount: number): number {
  if (previousCount <= 0) {
    return currentCount > 0 ? 100 : 0
  }

  return Number((((currentCount - previousCount) / previousCount) * 100).toFixed(1))
}

function formatDateId(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return '-'
  const parsed = new Date(dateInput)
  if (Number.isNaN(parsed.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(parsed)
}

export class StaffDashboardService {
  static async getDashboardData(
    userId: string,
    params?: {
      period?: StaffCategoryPeriod
      search?: string
    }
  ): Promise<StaffDashboardPayload> {
    const period: StaffCategoryPeriod = params?.period ?? 'month'
    const search = (params?.search ?? '').trim().toLowerCase()
    const periodStart = getPeriodStartDate(period)

    const now = new Date()
    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(now.getDate() - 30)
    const sixtyDaysAgo = new Date(now)
    sixtyDaysAgo.setDate(now.getDate() - 60)

    const [
      currentUser,
      trainings,
      recentTrainingsCount,
      prevTrainingsCount,
      registeredParticipants,
      recentParticipantsCount,
      prevParticipantsCount,
      pendingParticipants,
      pendingRegistrations,
      recentRegistrationsCount,
      prevRegistrationsCount,
      issuedCertificates,
      recentIssuedCertificatesCount,
      prevIssuedCertificatesCount,
      draftCertificates,
      passedReadyCertificates,
      pendingAssessments,
      trainingParticipants,
      registrations,
      certificates,
      categories
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          fullName: true,
          employee: {
            select: {
              department: true,
              position: true
            }
          }
        }
      }),
      prisma.training.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          status: true,
          categoryId: true,
          createdAt: true
        }
      }),
      prisma.training.count({
        where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo } }
      }),
      prisma.training.count({
        where: {
          deletedAt: null,
          createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo }
        }
      }),
      prisma.participantProfile.count(),
      prisma.participantProfile.count({
        where: { createdAt: { gte: thirtyDaysAgo } }
      }),
      prisma.participantProfile.count({
        where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } }
      }),
      prisma.participantProfile.count({
        where: { verificationStatus: 'PENDING' }
      }),
      prisma.trainingRegistration.count({
        where: { registrationStatus: 'PENDING' }
      }),
      prisma.trainingRegistration.count({
        where: { registeredAt: { gte: thirtyDaysAgo } }
      }),
      prisma.trainingRegistration.count({
        where: { registeredAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } }
      }),
      prisma.trainingCertificate.count({
        where: { status: 'ISSUED' }
      }),
      prisma.trainingCertificate.count({
        where: { status: 'ISSUED', issuedAt: { gte: thirtyDaysAgo } }
      }),
      prisma.trainingCertificate.count({
        where: {
          status: 'ISSUED',
          issuedAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo }
        }
      }),
      prisma.trainingCertificate.count({
        where: { status: 'DRAFT' }
      }),
      prisma.trainingAssessment.count({
        where: {
          isPassed: true,
          OR: [{ certificate: { is: null } }, { certificate: { is: { status: 'DRAFT' } } }]
        }
      }),
      prisma.trainingAssessment.count({
        where: { status: 'DRAFT' }
      }),
      prisma.trainingParticipant.findMany({
        select: {
          id: true,
          attendanceStatus: true
        }
      }),
      prisma.trainingRegistration.findMany({
        orderBy: { registeredAt: 'desc' },
        take: 40,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              profile: { select: { avatarUrl: true } }
            }
          },
          training: {
            select: {
              id: true,
              title: true
            }
          }
        }
      }),
      prisma.trainingCertificate.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 8,
        select: {
          id: true,
          certificateNumber: true,
          status: true,
          issuedAt: true,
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
                  email: true,
                  profile: { select: { avatarUrl: true } }
                }
              }
            }
          }
        }
      }),
      prisma.trainingCategory.findMany({
        where: { isActive: true, deletedAt: null },
        include: {
          trainings: {
            where: {
              deletedAt: null,
              createdAt: { gte: periodStart }
            },
            select: {
              id: true,
              _count: {
                select: { registrations: true }
              }
            }
          }
        }
      })
    ])

    const totalTrainings = trainings.length
    const completedTrainings = trainings.filter(t => t.status === 'COMPLETED').length
    const ongoingTrainings = trainings.filter(t => t.status === 'ONGOING').length
    const upcomingTrainings = trainings.filter(t => t.status === 'OPEN').length
    const draftTrainings = trainings.filter(t => t.status === 'DRAFT').length
    const activeTrainings = ongoingTrainings + upcomingTrainings

    const statusRows = [
      { label: 'Selesai', value: completedTrainings },
      { label: 'Berjalan', value: ongoingTrainings },
      { label: 'Akan Dimulai', value: upcomingTrainings },
      { label: 'Draft', value: draftTrainings }
    ]

    const breakdown = statusRows.map(row => ({
      label: row.label,
      value: row.value,
      percentage:
        totalTrainings > 0 ? Math.round((row.value / totalTrainings) * 100) : 0
    }))

    const totalTrackedParticipants = trainingParticipants.length || 1
    const attendingCount = trainingParticipants.filter(
      p => p.attendanceStatus === 'ATTENDED'
    ).length
    const completedCount = trainingParticipants.filter(
      p => p.attendanceStatus === 'COMPLETED'
    ).length
    const waitingCount = registrations.filter(
      r => r.registrationStatus === 'PENDING' || r.registrationStatus === 'WAITLISTED'
    ).length
    const registeredInClassCount = trainingParticipants.filter(
      p => p.attendanceStatus === 'REGISTERED'
    ).length

    const participantStatus: StaffDashboardPayload['overview']['participantStatus'] = [
      {
        title: 'Sedang Mengikuti',
        participants: attendingCount,
        progress: Math.round((attendingCount / totalTrackedParticipants) * 100),
        color: 'primary'
      },
      {
        title: 'Selesai Pelatihan',
        participants: completedCount,
        progress: Math.round((completedCount / totalTrackedParticipants) * 100),
        color: 'success'
      },
      {
        title: 'Menunggu Persetujuan',
        participants: waitingCount,
        progress: Math.round((waitingCount / totalTrackedParticipants) * 100),
        color: 'warning'
      },
      {
        title: 'Terdaftar di Kelas',
        participants: registeredInClassCount,
        progress: Math.round((registeredInClassCount / totalTrackedParticipants) * 100),
        color: 'info'
      }
    ]

    const rawCategories = categories
      .map((cat, idx) => {
        const interestScore = cat.trainings.reduce(
          (sum, tr) => sum + (tr._count.registrations > 0 ? tr._count.registrations : 1),
          0
        )

        return {
          title: cat.name,
          count: interestScore,
          value: 0,
          colorClass: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
        }
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)

    const totalCategoryScore = rawCategories.reduce((acc, item) => acc + item.count, 0)
    const normalizedCategories = rawCategories.map((item, idx) => ({
      ...item,
      value:
        totalCategoryScore > 0 ? Math.round((item.count / totalCategoryScore) * 100) : 0,
      colorClass: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
    }))

    const recentRegistrations: StaffRecentRegistrationItem[] = registrations
      .map((reg, index) => {
        let status: StaffRecentRegistrationItem['status'] = 'Menunggu'
        let statusColor: StaffRecentRegistrationItem['statusColor'] = 'warning'

        if (reg.registrationStatus === 'APPROVED') {
          status = 'Diterima'
          statusColor = 'success'
        } else if (
          reg.registrationStatus === 'REJECTED' ||
          reg.registrationStatus === 'CANCELLED'
        ) {
          status = 'Ditolak'
          statusColor = 'error'
        }

        return {
          id: reg.id,
          name: reg.user.fullName,
          email: reg.user.email ?? '-',
          training: reg.training.title,
          date: formatDateId(reg.registeredAt ?? reg.createdAt),
          status,
          statusColor,
          avatar: reg.user.profile?.avatarUrl || `/images/avatars/${(index % 6) + 1}.png`
        }
      })
      .filter(item => {
        if (!search) return true
        return (
          item.name.toLowerCase().includes(search) ||
          item.email.toLowerCase().includes(search) ||
          item.training.toLowerCase().includes(search)
        )
      })
      .slice(0, 10)

    const recentCertificates: StaffCertificateQueueItem[] = certificates.map((cert, index) => {
      const status = cert.status
      const statusLabel =
        status === 'ISSUED' ? 'Terbit' : status === 'REVOKED' ? 'Dicabut' : 'Draft'
      const statusColor: StaffCertificateQueueItem['statusColor'] =
        status === 'ISSUED' ? 'success' : status === 'REVOKED' ? 'error' : 'warning'

      return {
        id: cert.id,
        certificateNumber: cert.certificateNumber,
        participantName: cert.participant.user.fullName,
        participantEmail: cert.participant.user.email ?? '-',
        participantAvatar:
          cert.participant.user.profile?.avatarUrl ||
          `/images/avatars/${(index % 6) + 1}.png`,
        trainingTitle: cert.training.title,
        trainingCode: cert.training.code,
        status,
        statusLabel,
        statusColor,
        issuedAt: formatDateId(cert.issuedAt)
      }
    })

    const actionItems: StaffActionItem[] = [
      {
        key: 'pendingParticipants',
        title: 'Verifikasi Peserta',
        description: 'Akun peserta menunggu verifikasi data',
        count: pendingParticipants,
        icon: 'tabler-user-check',
        color: 'warning',
        href: '/staff/participants'
      },
      {
        key: 'pendingRegistrations',
        title: 'Pendaftaran Pelatihan',
        description: 'Pengajuan peserta menunggu persetujuan',
        count: pendingRegistrations,
        icon: 'tabler-clipboard-check',
        color: 'primary',
        href: '/staff/registrations'
      },
      {
        key: 'pendingAssessments',
        title: 'Penilaian Peserta',
        description: 'Draft nilai peserta perlu ditinjau',
        count: pendingAssessments,
        icon: 'tabler-award',
        color: 'info',
        href: '/staff/assessments'
      },
      {
        key: 'certificatesReady',
        title: 'Penerbitan Sertifikat',
        description: 'Peserta lulus / draft sertifikat siap terbit',
        count: passedReadyCertificates,
        icon: 'tabler-certificate',
        color: 'success',
        href: '/staff/certificates'
      },
      {
        key: 'activeTrainings',
        title: 'Pelatihan Berjalan & Buka',
        description: 'Pantau jadwal dan progres kelas (lihat saja)',
        count: activeTrainings,
        icon: 'tabler-school',
        color: 'secondary',
        href: '/staff/trainings'
      }
    ]

    return {
      staff: {
        fullName: currentUser?.fullName?.trim() || 'Pegawai DISKOP',
        department: currentUser?.employee?.department ?? null,
        position: currentUser?.employee?.position ?? null
      },
      overview: {
        summary: {
          totalTrainings,
          activeTrainings,
          registeredParticipants,
          pendingParticipants,
          pendingRegistrations,
          issuedCertificates,
          draftCertificates,
          passedReadyCertificates,
          growth: {
            participants: calcGrowthPercent(recentParticipantsCount, prevParticipantsCount),
            registrations: calcGrowthPercent(recentRegistrationsCount, prevRegistrationsCount),
            certificates: calcGrowthPercent(
              recentIssuedCertificatesCount,
              prevIssuedCertificatesCount
            )
          }
        },
        trainingStatus: {
          total: totalTrainings,
          growth: calcGrowthPercent(recentTrainingsCount, prevTrainingsCount),
          breakdown
        },
        participantStatus
      },
      categories: {
        period,
        labels: normalizedCategories.map(c => c.title),
        series: normalizedCategories.map(c => c.value),
        leftColumn: normalizedCategories.slice(0, 3),
        rightColumn: normalizedCategories.slice(3, 6)
      },
      actionItems,
      recentRegistrations,
      recentCertificates
    }
  }
}
