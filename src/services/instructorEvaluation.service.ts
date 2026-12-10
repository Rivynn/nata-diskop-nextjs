import {
  EngagementStatus,
  EvaluatorSource,
  type PrismaClient
} from '@/generated/prisma/client'

export type EvaluationSource = 'peserta' | 'pegawai' | 'mitra'
export type EvaluationVisibility = 'visible' | 'hidden'

export type InstructorEvaluationProfileDTO = {
  id: string
  userId: string
  name: string
  username: string
  avatar: string
  position: string
  expertise: string[]
  rating: number
  totalReviews: number
  totalTrainings: number
  totalParticipants: number
  status: 'active' | 'inactive'
}

export type EvaluationItemDTO = {
  id: string
  source: EvaluationSource
  evaluator: {
    name: string
    username: string
    avatar: string
  }
  training: string
  rating: number
  title: string
  comment: string
  date: string
  visibility: EvaluationVisibility
}

export type RatingBreakdownItemDTO = {
  rating: number
  value: number
}

export type SourceSummaryDTO = {
  source: EvaluationSource
  totalReviews: number
  weightedRating: number
  positivePercentage: number
  weeklyGrowth: number
  breakdown: RatingBreakdownItemDTO[]
}

export type WeeklyStatisticsDTO = {
  series: number[]
  newReviews: number
  change: number
  positivePercentage: number
}

export type InstructorEvaluationPayloadDTO = {
  instructor: InstructorEvaluationProfileDTO
  source: EvaluationSource
  summary: SourceSummaryDTO
  statistics: WeeklyStatisticsDTO
  reviews: EvaluationItemDTO[]
}

export class InstructorEvaluationServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'InstructorEvaluationServiceError'
    this.statusCode = statusCode
  }
}

export function normalizeEvaluationSource(raw?: string | null): EvaluationSource {
  if (raw === 'pegawai' || raw === 'mitra' || raw === 'peserta') {
    return raw
  }
  return 'peserta'
}

function mapSourceToEnum(source: EvaluationSource): EvaluatorSource {
  if (source === 'pegawai') return EvaluatorSource.STAFF
  if (source === 'mitra') return EvaluatorSource.VENDOR
  return EvaluatorSource.PARTICIPANT
}

function buildSummaryFromReviews(
  source: EvaluationSource,
  reviews: EvaluationItemDTO[],
  fallbackRating: number
): SourceSummaryDTO {
  const countsMap = new Map<number, number>([
    [5, 0],
    [4, 0],
    [3, 0],
    [2, 0],
    [1, 0]
  ])

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  let weeklyGrowth = 0

  for (const rev of reviews) {
    const rounded = Math.min(5, Math.max(1, Math.round(Number(rev.rating || 0))))
    countsMap.set(rounded, (countsMap.get(rounded) ?? 0) + 1)

    const parsedDate = new Date(rev.date)
    if (!Number.isNaN(parsedDate.getTime()) && parsedDate >= sevenDaysAgo) {
      weeklyGrowth += 1
    }
  }

  const breakdown: RatingBreakdownItemDTO[] = [5, 4, 3, 2, 1].map(rating => ({
    rating,
    value: countsMap.get(rating) ?? 0
  }))

  const totalReviews = breakdown.reduce((acc, item) => acc + item.value, 0)
  const weightedSum = breakdown.reduce((acc, item) => acc + item.rating * item.value, 0)
  const weightedRating =
    totalReviews > 0 ? weightedSum / totalReviews : Number(fallbackRating || 0)

  const positiveCount = breakdown
    .filter(item => item.rating >= 4)
    .reduce((acc, item) => acc + item.value, 0)

  const positivePercentage =
    totalReviews > 0 ? Math.round((positiveCount / totalReviews) * 100) : 0

  return {
    source,
    totalReviews,
    weightedRating,
    positivePercentage,
    weeklyGrowth,
    breakdown
  }
}

function buildWeeklyStatistics(
  reviews: EvaluationItemDTO[],
  positivePercentage: number
): WeeklyStatisticsDTO {
  const now = Date.now()
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
  const currentWindowStart = now - sevenDaysMs
  const previousWindowStart = now - 2 * sevenDaysMs

  const dayCounts = [0, 0, 0, 0, 0, 0, 0]
  let newReviews = 0
  let previousReviews = 0

  for (const rev of reviews) {
    const parsedTime = new Date(rev.date).getTime()
    if (Number.isNaN(parsedTime)) continue

    if (parsedTime >= currentWindowStart) {
      newReviews += 1
      const jsDay = new Date(parsedTime).getDay()
      const monFirstIndex = jsDay === 0 ? 6 : jsDay - 1
      dayCounts[monFirstIndex] += 1
    } else if (parsedTime >= previousWindowStart) {
      previousReviews += 1
    }
  }

  const change =
    previousReviews > 0
      ? Number((((newReviews - previousReviews) / previousReviews) * 100).toFixed(1))
      : newReviews > 0
        ? 100
        : 0

  return {
    series: dayCounts,
    newReviews,
    change,
    positivePercentage
  }
}

async function findTrainerProfileRecord(prisma: PrismaClient, idOrUserId: string) {
  const includeConfig = {
    user: {
      select: {
        id: true,
        fullName: true,
        username: true,
        isActive: true,
        profile: {
          select: {
            avatarUrl: true
          }
        }
      }
    },
    expertises: {
      include: {
        expertise: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [{ isPrimary: 'desc' as const }, { expertise: { name: 'asc' as const } }]
    }
  }

  const byId = await prisma.trainerProfile.findFirst({
    where: {
      id: idOrUserId,
      user: { deletedAt: null }
    },
    include: includeConfig
  })

  if (byId) return byId

  return prisma.trainerProfile.findFirst({
    where: {
      userId: idOrUserId,
      user: { deletedAt: null }
    },
    include: includeConfig
  })
}

export async function getInstructorEvaluationsService(
  prisma: PrismaClient,
  instructorId: string,
  rawSource?: string | null
): Promise<InstructorEvaluationPayloadDTO> {
  const cleanId = instructorId?.trim()
  if (!cleanId) {
    throw new InstructorEvaluationServiceError('ID pelatih tidak valid.', 400)
  }

  const source = normalizeEvaluationSource(rawSource)
  const evaluatorSourceEnum = mapSourceToEnum(source)
  const profile = await findTrainerProfileRecord(prisma, cleanId)

  if (!profile) {
    throw new InstructorEvaluationServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const isActive =
    profile.engagementStatus === EngagementStatus.ACTIVE && profile.user.isActive

  const instructor: InstructorEvaluationProfileDTO = {
    id: profile.id,
    userId: profile.user.id,
    name: profile.user.fullName,
    username: profile.user.username ? `@${profile.user.username}` : '',
    avatar: profile.user.profile?.avatarUrl || '/images/avatars/1.png',
    position: profile.position || profile.specialization || 'Pelatih',
    expertise: profile.expertises.map(te => te.expertise.name),
    rating: Number(profile.rating ?? 0),
    totalReviews: profile.totalReviews ?? 0,
    totalTrainings: profile.totalTrainings ?? 0,
    totalParticipants: profile.totalParticipants ?? 0,
    status: isActive ? 'active' : 'inactive'
  }

  const ratingRows = await prisma.trainerRating.findMany({
    where: {
      trainerProfileId: profile.id,
      evaluatorSource: evaluatorSourceEnum
    },
    orderBy: { createdAt: 'desc' },
    include: {
      reviewer: {
        select: {
          fullName: true,
          username: true,
          profile: {
            select: {
              avatarUrl: true
            }
          }
        }
      },
      training: {
        select: {
          title: true
        }
      }
    }
  })

  const reviews: EvaluationItemDTO[] = ratingRows.map(row => ({
    id: row.id,
    source,
    evaluator: {
      name: row.reviewer?.fullName || 'Evaluator',
      username: row.reviewer?.username ? `@${row.reviewer.username}` : '',
      avatar: row.reviewer?.profile?.avatarUrl || '/images/avatars/1.png'
    },
    training: row.training?.title || 'Program Pelatihan',
    rating: Number(row.rating ?? 5),
    title: row.title || 'Evaluasi Pelatih',
    comment: row.comment || '',
    date: row.createdAt.toISOString().slice(0, 10),
    visibility: row.isVisible ? 'visible' : 'hidden'
  }))

  const summary = buildSummaryFromReviews(source, reviews, instructor.rating)
  const statistics = buildWeeklyStatistics(reviews, summary.positivePercentage)

  return {
    instructor,
    source,
    summary,
    statistics,
    reviews
  }
}

export async function updateEvaluationVisibilityService(
  prisma: PrismaClient,
  instructorId: string,
  evaluationId: string | number,
  visibility: EvaluationVisibility
) {
  const profile = await findTrainerProfileRecord(prisma, instructorId)
  if (!profile) {
    throw new InstructorEvaluationServiceError('Data pelatih tidak ditemukan.', 404)
  }

  const idStr = String(evaluationId)
  const existing = await prisma.trainerRating.findFirst({
    where: {
      id: idStr,
      trainerProfileId: profile.id
    },
    select: { id: true }
  })

  if (!existing) {
    throw new InstructorEvaluationServiceError('Data evaluasi tidak ditemukan.', 404)
  }

  const isVisible = visibility === 'visible'
  await prisma.trainerRating.update({
    where: { id: idStr },
    data: { isVisible }
  })

  return { id: idStr, visibility }
}
