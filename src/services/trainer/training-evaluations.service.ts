import { prisma } from '@/libs/prisma'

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

const avg = (nums: number[]) =>
  nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : 0

export const TrainerTrainingEvaluationsService = {
  async getEvaluationsByUserAndTrainingId(
    userId: string,
    trainingId: string
  ): Promise<ServiceResult<TrainerTrainingEvaluationsPayload>> {
    if (!trainingId?.trim()) {
      return { success: false, statusCode: 400, message: 'ID pelatihan wajib diisi.' }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: trainingId,
        deletedAt: null,
        instructors: {
          some: {
            trainerProfile: { userId }
          }
        }
      },
      select: {
        id: true,
        code: true,
        title: true,
        batchLabel: true,
        _count: {
          select: { participants: true }
        },
        ratings: {
          where: {
            isVisible: true,
            trainerProfile: { userId }
          },
          orderBy: { createdAt: 'desc' },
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
                profile: { select: { avatarUrl: true } },
                participantProfile: { select: { participantCode: true } }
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

    const evaluations: TrainerEvaluationItem[] = training.ratings.map(r => {
      const score = Number(r.rating ?? 0)

      return {
        id: r.id,
        participantName: r.reviewer?.fullName ?? 'Peserta Anonim',
        participantCode: r.reviewer?.participantProfile?.participantCode ?? null,
        avatarUrl: r.reviewer?.profile?.avatarUrl ?? null,
        overallRating: score,
        materialRating: null,
        instructorRating: score,
        facilityRating: null,
        title: r.title ?? null,
        comment: r.comment ?? null,
        suggestion: null,
        evaluatorSource: String(r.evaluatorSource),
        submittedAt: r.createdAt.toISOString()
      }
    })

    const totalParticipants = training._count.participants
    const totalRespondents = evaluations.length
    const responseRate =
      totalParticipants > 0 ? Math.round((totalRespondents / totalParticipants) * 100) : 0

    const averageOverallRating = avg(evaluations.map(e => e.overallRating))
    const averageMaterialRating = avg(
      evaluations.map(e => e.materialRating).filter((v): v is number => v !== null)
    )
    const averageInstructorRating = avg(
      evaluations.map(e => e.instructorRating).filter((v): v is number => v !== null)
    )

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
          responseRate,
          averageOverallRating,
          averageMaterialRating,
          averageInstructorRating
        },
        evaluations
      }
    }
  }
}
