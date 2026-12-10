import { prisma } from '@/libs/prisma'

export type TrainerEvaluationSource = 'PARTICIPANT' | 'STAFF' | 'VENDOR'

export type TrainerEvaluationRow = {
  id: string
  reviewerName: string
  reviewerEmail: string | null
  reviewerAvatar: string | null
  evaluatorSource: TrainerEvaluationSource
  evaluatorSourceLabel: string
  title: string | null
  comment: string | null
  rating: number
  isVisible: boolean
  statusLabel: string
  createdAt: string
  trainingId: string | null
  trainingCode: string | null
  trainingTitle: string | null
  trainingBatch: string | null
}

export type TrainerEvaluationBreakdownItem = {
  rating: number
  count: number
  percentage: number
}

export type TrainerEvaluationSummary = {
  averageRating: number
  totalRatings: number
  visibleCount: number
  hiddenCount: number
  recentWeekCount: number
  positivePercentage: number
  weeklySeries: number[]
  breakdown: TrainerEvaluationBreakdownItem[]
}

export type TrainerEvaluationsPayload = {
  trainer: {
    id: string
    trainerCode: string | null
    fullName: string
    storedRating: number
    storedTotalReviews: number
  }
  summary: TrainerEvaluationSummary
  evaluations: TrainerEvaluationRow[]
}

export type TrainerEvaluationItem = {
  id: string
  participantName: string
  participantCode: string | null
  avatarUrl: string | null
  overallRating: number
  materialRating: number | null
  instructorRating: number | null
  facilityRating: number | null
  title: string | null
  comment: string | null
  suggestion: string | null
  evaluatorSource: string
  submittedAt: string
}

export type TrainerTrainingEvaluationsPayload = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
  }
  stats: {
    totalParticipants: number
    totalRespondents: number
    responseRate: number
    averageOverallRating: number
    averageMaterialRating: number
    averageInstructorRating: number
  }
  evaluations: TrainerEvaluationItem[]
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

const sourceLabelMap: Record<TrainerEvaluationSource, string> = {
  PARTICIPANT: 'Peserta Pelatihan',
  STAFF: 'Staf / Admin',
  VENDOR: 'Mitra / Vendor'
}

const defaultReviewerMap: Record<TrainerEvaluationSource, string> = {
  PARTICIPANT: 'Peserta Pelatihan',
  STAFF: 'Staf / Admin',
  VENDOR: 'Mitra / Vendor'
}

const normalizeEvaluatorSource = (raw: unknown): TrainerEvaluationSource => {
  const value = String(raw ?? '').toUpperCase()
  if (value === 'STAFF' || value === 'VENDOR') return value
  return 'PARTICIPANT'
}

const normalizeRating = (raw: unknown): number => {
  const num = Number(raw ?? 0)
  if (!Number.isFinite(num)) return 0
  return Math.min(5, Math.max(0, num))
}

const calculateAverage = (values: number[], precision = 1): number => {
  if (values.length === 0) return 0
  const sum = values.reduce((acc, val) => acc + val, 0)
  return Number((sum / values.length).toFixed(precision))
}

const calculateResponseRate = (totalRespondents: number, totalParticipants: number): number => {
  if (totalParticipants <= 0) return 0
  return Math.min(100, Math.round((totalRespondents / totalParticipants) * 100))
}

const buildEvaluationSummary = (evaluations: TrainerEvaluationRow[]): TrainerEvaluationSummary => {
  const totalRatings = evaluations.length
  const visibleCount = evaluations.filter(item => item.isVisible).length
  const hiddenCount = totalRatings - visibleCount
  const positiveCount = evaluations.filter(item => item.rating >= 4).length
  const positivePercentage = totalRatings > 0 ? Math.round((positiveCount / totalRatings) * 100) : 0

  const averageRating = calculateAverage(
    evaluations.map(item => item.rating),
    2
  )

  const breakdownCounts = new Map<number, number>([
    [5, 0],
    [4, 0],
    [3, 0],
    [2, 0],
    [1, 0]
  ])

  const weeklySeries = [0, 0, 0, 0, 0, 0, 0]
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const msPerDay = 24 * 60 * 60 * 1000

  for (const item of evaluations) {
    const rounded = Math.min(5, Math.max(1, Math.round(item.rating)))
    breakdownCounts.set(rounded, (breakdownCounts.get(rounded) ?? 0) + 1)

    const createdDate = new Date(item.createdAt)
    if (!Number.isNaN(createdDate.getTime())) {
      const createdDayStart = new Date(
        createdDate.getFullYear(),
        createdDate.getMonth(),
        createdDate.getDate()
      ).getTime()
      const diffDays = Math.round((todayStart - createdDayStart) / msPerDay)

      if (diffDays >= 0 && diffDays <= 6) {
        const bucketIndex = 6 - diffDays
        weeklySeries[bucketIndex] += 1
      }
    }
  }

  const recentWeekCount = weeklySeries.reduce((acc, count) => acc + count, 0)
  const breakdown: TrainerEvaluationBreakdownItem[] = [5, 4, 3, 2, 1].map(rating => {
    const count = breakdownCounts.get(rating) ?? 0
    return {
      rating,
      count,
      percentage: totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0
    }
  })

  return {
    averageRating,
    totalRatings,
    visibleCount,
    hiddenCount,
    recentWeekCount,
    positivePercentage,
    weeklySeries,
    breakdown
  }
}

export const TrainerTrainingEvaluationsService = {
  async getEvaluationsByUserId(userId: string): Promise<ServiceResult<TrainerEvaluationsPayload>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return {
        success: false,
        statusCode: 401,
        message: 'Sesi pengguna tidak valid.'
      }
    }

    const trainerProfile = await prisma.trainerProfile.findFirst({
      where: {
        userId: cleanUserId,
        user: {
          deletedAt: null
        }
      },
      select: {
        id: true,
        trainerCode: true,
        rating: true,
        totalReviews: true,
        user: {
          select: {
            fullName: true
          }
        },
        ratings: {
          orderBy: {
            createdAt: 'desc'
          },
          select: {
            id: true,
            evaluatorSource: true,
            rating: true,
            title: true,
            comment: true,
            isVisible: true,
            createdAt: true,
            trainingId: true,
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true
              }
            },
            reviewer: {
              select: {
                fullName: true,
                email: true,
                profile: {
                  select: {
                    avatarUrl: true
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!trainerProfile) {
      return {
        success: false,
        statusCode: 404,
        message: 'Profil pelatih tidak ditemukan.'
      }
    }

    const evaluations: TrainerEvaluationRow[] = trainerProfile.ratings.map(item => {
      const source = normalizeEvaluatorSource(item.evaluatorSource)
      const isVisible = Boolean(item.isVisible)

      return {
        id: item.id,
        reviewerName: item.reviewer?.fullName?.trim() || defaultReviewerMap[source],
        reviewerEmail: item.reviewer?.email ?? null,
        reviewerAvatar: item.reviewer?.profile?.avatarUrl ?? null,
        evaluatorSource: source,
        evaluatorSourceLabel: sourceLabelMap[source],
        title: item.title?.trim() ? item.title.trim() : null,
        comment: item.comment?.trim() ? item.comment.trim() : null,
        rating: normalizeRating(item.rating),
        isVisible,
        statusLabel: isVisible ? 'Dipublikasikan' : 'Disembunyikan',
        createdAt: item.createdAt.toISOString(),
        trainingId: item.training?.id ?? item.trainingId ?? null,
        trainingCode: item.training?.code ?? null,
        trainingTitle: item.training?.title ?? null,
        trainingBatch: item.training?.batchLabel ?? null
      }
    })

    const summary = buildEvaluationSummary(evaluations)

    return {
      success: true,
      statusCode: 200,
      data: {
        trainer: {
          id: trainerProfile.id,
          trainerCode: trainerProfile.trainerCode,
          fullName: trainerProfile.user.fullName,
          storedRating: normalizeRating(trainerProfile.rating),
          storedTotalReviews: trainerProfile.totalReviews
        },
        summary,
        evaluations
      }
    }
  },

  async getEvaluationsByUserAndTrainingId(
    userId: string,
    trainingId: string
  ): Promise<ServiceResult<TrainerTrainingEvaluationsPayload>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''
    const cleanTrainingId = typeof trainingId === 'string' ? trainingId.trim() : ''

    if (!cleanUserId) {
      return {
        success: false,
        statusCode: 401,
        message: 'Sesi pengguna tidak valid.'
      }
    }

    if (!cleanTrainingId) {
      return {
        success: false,
        statusCode: 400,
        message: 'ID pelatihan wajib diisi.'
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: cleanTrainingId,
        deletedAt: null,
        instructors: {
          some: {
            trainerProfile: {
              userId: cleanUserId
            }
          }
        }
      },
      select: {
        id: true,
        code: true,
        title: true,
        batchLabel: true,
        _count: {
          select: {
            participants: true
          }
        },
        ratings: {
          where: {
            isVisible: true
          },
          orderBy: {
            createdAt: 'desc'
          },
          select: {
            id: true,
            evaluatorSource: true,
            rating: true,
            title: true,
            comment: true,
            createdAt: true,
            reviewer: {
              select: {
                fullName: true,
                profile: {
                  select: {
                    avatarUrl: true
                  }
                },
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

    if (!training) {
      return {
        success: false,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan atau Anda tidak memiliki akses di workspace ini.'
      }
    }

    const evaluations: TrainerEvaluationItem[] = training.ratings.map(item => {
      const score = normalizeRating(item.rating)

      return {
        id: item.id,
        participantName: item.reviewer?.fullName ?? 'Peserta',
        participantCode: item.reviewer?.participantProfile?.participantCode ?? null,
        avatarUrl: item.reviewer?.profile?.avatarUrl ?? null,
        overallRating: score,
        materialRating: null,
        instructorRating: score,
        facilityRating: null,
        title: item.title?.trim() ? item.title.trim() : null,
        comment: item.comment?.trim() ? item.comment.trim() : null,
        suggestion: null,
        evaluatorSource: String(item.evaluatorSource),
        submittedAt: item.createdAt.toISOString()
      }
    })

    const totalParticipants = training._count.participants
    const totalRespondents = evaluations.length

    return {
      success: true,
      statusCode: 200,
      data: {
        training: {
          id: training.id,
          code: training.code,
          title: training.title,
          batchLabel: training.batchLabel
        },
        stats: {
          totalParticipants,
          totalRespondents,
          responseRate: calculateResponseRate(totalRespondents, totalParticipants),
          averageOverallRating: calculateAverage(evaluations.map(e => e.overallRating)),
          averageMaterialRating: 0,
          averageInstructorRating: calculateAverage(
            evaluations.map(e => e.instructorRating).filter((val): val is number => typeof val === 'number')
          )
        },
        evaluations
      }
    }
  }
}
