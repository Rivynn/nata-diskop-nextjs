import { prisma } from '@/libs/prisma'

export type CategoryPeriod = 'month' | 'quarter' | 'year'
export type InstructorSortType = 'trainings' | 'participants' | 'rating' | 'completion'

export type DashboardOverviewData = {
  summary: {
    totalTrainings: number
    registeredParticipants: number
    activeInstructors: number
    activePartners: number
    growth: {
      trainings: number
      participants: number
      instructors: number
      partners: number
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

export type CategoryInterestItem = {
  title: string
  value: number
  count: number
  colorClass: string
}

export type RecentRegistrationItem = {
  id: string
  name: string
  email: string
  training: string
  date: string
  status: 'Diterima' | 'Ditolak' | 'Menunggu'
  statusColor: 'success' | 'error' | 'warning'
  avatar: string
}

export type PopularInstructorItem = {
  id: string
  name: string
  specialization: string
  totalTrainings: number
  totalParticipants: number
  rating: number
  completionRate: number
  avatar: string
}

export type AdminDashboardPayload = {
  overview: DashboardOverviewData
  categories: {
    period: CategoryPeriod
    labels: string[]
    series: number[]
    leftColumn: CategoryInterestItem[]
    rightColumn: CategoryInterestItem[]
  }
  recentRegistrations: RecentRegistrationItem[]
  popularInstructors: PopularInstructorItem[]
}

const CATEGORY_COLORS = [
  'text-primary',
  'text-info',
  'text-success',
  'text-secondary',
  'text-error',
  'text-warning'
]

function getPeriodStartDate(period: CategoryPeriod): Date {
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

export class AdminDashboardService {
  static async getDashboardData(params?: {
    period?: CategoryPeriod
    sortBy?: InstructorSortType
    search?: string
  }): Promise<AdminDashboardPayload> {
    const period: CategoryPeriod = params?.period ?? 'month'
    const sortBy: InstructorSortType = params?.sortBy ?? 'trainings'
    const search = (params?.search ?? '').trim().toLowerCase()
    const periodStart = getPeriodStartDate(period)

    const now = new Date()
    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(now.getDate() - 30)
    const sixtyDaysAgo = new Date(now)
    sixtyDaysAgo.setDate(now.getDate() - 60)

    const [
      trainings,
      totalTrainings,
      recentTrainingsCount,
      prevTrainingsCount,
      registeredParticipants,
      recentParticipantsCount,
      prevParticipantsCount,
      trainerProfiles,
      activePartners,
      recentPartnersCount,
      prevPartnersCount,
      trainingParticipants,
      registrations,
      categories
    ] = await Promise.all([
      prisma.training.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          status: true,
          categoryId: true,
          createdAt: true
        }
      }),
      prisma.training.count({ where: { deletedAt: null } }),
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
      prisma.trainerProfile.findMany({
        where: {
          engagementStatus: 'ACTIVE',
          user: { deletedAt: null, isActive: true }
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              createdAt: true,
              profile: { select: { avatarUrl: true } }
            }
          },
          expertises: {
            include: {
              expertise: { select: { name: true } }
            }
          },
          trainingAssignments: {
            include: {
              training: {
                select: {
                  id: true,
                  deletedAt: true,
                  registrations: { select: { id: true } },
                  assessments: { select: { isPassed: true } }
                }
              }
            }
          }
        }
      }),
      prisma.vendor.count({
        where: { deletedAt: null, status: 'ACTIVE' }
      }),
      prisma.vendor.count({
        where: {
          deletedAt: null,
          status: 'ACTIVE',
          createdAt: { gte: thirtyDaysAgo }
        }
      }),
      prisma.vendor.count({
        where: {
          deletedAt: null,
          status: 'ACTIVE',
          createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo }
        }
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

    // 1. Growth metrics
    const recentInstructorsCount = trainerProfiles.filter(
      t => t.createdAt >= thirtyDaysAgo
    ).length
    const prevInstructorsCount = trainerProfiles.filter(
      t => t.createdAt >= sixtyDaysAgo && t.createdAt < thirtyDaysAgo
    ).length

    const trainingsGrowth = calcGrowthPercent(recentTrainingsCount, prevTrainingsCount)
    const participantsGrowth = calcGrowthPercent(
      recentParticipantsCount,
      prevParticipantsCount
    )
    const instructorsGrowth = calcGrowthPercent(
      recentInstructorsCount,
      prevInstructorsCount
    )
    const partnersGrowth = calcGrowthPercent(recentPartnersCount, prevPartnersCount)

    // 2. Training status breakdown
    const completedTrainings = trainings.filter(t => t.status === 'COMPLETED').length
    const ongoingTrainings = trainings.filter(t => t.status === 'ONGOING').length
    const upcomingTrainings = trainings.filter(t => t.status === 'OPEN').length
    const draftTrainings = trainings.filter(t => t.status === 'DRAFT').length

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

    // 3. Participant status distribution (from TrainingParticipant & TrainingRegistration)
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
    const evaluationCount = trainingParticipants.filter(
      p => p.attendanceStatus === 'REGISTERED'
    ).length

    const participantStatus: DashboardOverviewData['participantStatus'] = [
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
        title: 'Menunggu Pelatihan',
        participants: waitingCount,
        progress: Math.round((waitingCount / totalTrackedParticipants) * 100),
        color: 'warning'
      },
      {
        title: 'Dalam Evaluasi',
        participants: evaluationCount,
        progress: Math.round((evaluationCount / totalTrackedParticipants) * 100),
        color: 'info'
      }
    ]

    // 4. Categories interest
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
    const normalizedCategories: CategoryInterestItem[] = rawCategories.map(
      (item, idx) => ({
        ...item,
        value:
          totalCategoryScore > 0
            ? Math.round((item.count / totalCategoryScore) * 100)
            : 0,
        colorClass: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
      })
    )

    // 5. Recent registrations
    const mappedRegistrations: RecentRegistrationItem[] = registrations
      .map((reg, index) => {
        let status: RecentRegistrationItem['status'] = 'Menunggu'
        let statusColor: RecentRegistrationItem['statusColor'] = 'warning'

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
          avatar:
            reg.user.profile?.avatarUrl || `/images/avatars/${(index % 6) + 1}.png`
        }
      })
      .filter(item => {
        if (!search) return true
        return (
          item.name.toLowerCase().includes(search) ||
          item.email.toLowerCase().includes(search) ||
          item.training.toLowerCase().includes(search) ||
          item.status.toLowerCase().includes(search)
        )
      })

    // 6. Popular instructors
    const mappedInstructors: PopularInstructorItem[] = trainerProfiles
      .map((tp, index) => {
        const activeAssignments = tp.trainingAssignments.filter(
          a => a.training && a.training.deletedAt === null
        )

        const computedTrainings =
          tp.totalTrainings > 0 ? tp.totalTrainings : activeAssignments.length

        const assignmentParticipants = activeAssignments.reduce(
          (sum, a) => sum + a.training.registrations.length,
          0
        )
        const computedParticipants =
          tp.totalParticipants > 0
            ? tp.totalParticipants
            : assignmentParticipants

        const allAssessments = activeAssignments.flatMap(
          a => a.training.assessments
        )
        const passedAssessments = allAssessments.filter(a => a.isPassed).length
        const completionRate =
          allAssessments.length > 0
            ? Math.round((passedAssessments / allAssessments.length) * 100)
            : 90

        const primaryExpertise =
          tp.expertises.find(e => e.isPrimary)?.expertise.name ??
          tp.expertises[0]?.expertise.name ??
          tp.specialization ??
          'Instruktur Pelatihan'

        return {
          id: tp.id,
          name: tp.user.fullName,
          specialization: primaryExpertise,
          totalTrainings: computedTrainings,
          totalParticipants: computedParticipants,
          rating: Number(tp.rating ?? 0),
          completionRate,
          avatar:
            tp.user.profile?.avatarUrl || `/images/avatars/${(index % 5) + 1}.png`
        }
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'participants':
            return b.totalParticipants - a.totalParticipants
          case 'rating':
            return b.rating - a.rating
          case 'completion':
            return b.completionRate - a.completionRate
          case 'trainings':
          default:
            return b.totalTrainings - a.totalTrainings
        }
      })
      .slice(0, 5)

    return {
      overview: {
        summary: {
          totalTrainings,
          registeredParticipants,
          activeInstructors: trainerProfiles.length,
          activePartners,
          growth: {
            trainings: trainingsGrowth,
            participants: participantsGrowth,
            instructors: instructorsGrowth,
            partners: partnersGrowth
          }
        },
        trainingStatus: {
          total: totalTrainings,
          growth: trainingsGrowth,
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
      recentRegistrations: mappedRegistrations,
      popularInstructors: mappedInstructors
    }
  }
}
