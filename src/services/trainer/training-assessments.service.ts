import { prisma } from '@/libs/prisma'
import {
  AssessmentStatus,
  TrainingHistoryAction
} from '@/generated/prisma/client'

export type TrainerAssessmentItem = {
  participantId: string
  userId: string
  fullName: string
  email: string | null
  participantCode: string | null
  institution: string | null
  businessName: string | null
  avatarUrl: string | null
  attendancePercentage: number
  attendedSessions: number
  totalSessions: number
  taskScore: number | null
  examScore: number | null
  practiceScore: number | null
  finalScore: number | null
  gradeLabel: string | null
  isPassed: boolean | null
  evaluationStatus: 'passed' | 'failed' | 'pending'
  feedback: string | null
  gradedByName: string | null
  updatedAt: string | null
}

export type TrainerTrainingAssessmentPayload = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    passingScore: number
  }
  stats: {
    totalParticipants: number
    pendingCount: number
    assessedCount: number
    passedCount: number
    averageScore: number
  }
  assessments: TrainerAssessmentItem[]
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

const clampScore = (v: unknown) => {
  const n = Number(v ?? 0)
  if (Number.isNaN(n)) return 0
  return Math.min(100, Math.max(0, n))
}

const computeGrade = (score: number, passingScore: number) => {
  const isPassed = score >= passingScore
  const gradeLabel =
    score >= 85 ? 'A' : score >= 75 ? 'B' : score >= 65 ? 'C' : 'D'
  return { isPassed, gradeLabel }
}

export const TrainerTrainingAssessmentsService = {
  async getAssessmentsByUserAndTrainingId(
    userId: string,
    trainingId: string
  ): Promise<ServiceResult<TrainerTrainingAssessmentPayload>> {
    if (!trainingId?.trim()) {
      return { success: false, statusCode: 400, message: 'ID pelatihan wajib diisi.' }
    }

    // Filter ketat ke 1 trainingId dan hanya jika userId terdaftar sebagai instruktur pelatihan tersebut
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
        passingScore: true,
        sessions: { select: { id: true } },
        participants: {
          orderBy: { joinedAt: 'asc' },
          select: {
            id: true,
            userId: true,
            user: {
              select: {
                fullName: true,
                email: true,
                profile: { select: { avatarUrl: true } },
                participantProfile: {
                  select: {
                    participantCode: true,
                    institution: true,
                    businessName: true
                  }
                }
              }
            },
            sessionAttendances: {
              where: { status: { in: ['PRESENT', 'LATE'] } },
              select: { id: true }
            },
            assessments: {
              take: 1,
              orderBy: { updatedAt: 'desc' },
              select: {
                taskScore: true,
                examScore: true,
                practiceScore: true,
                finalScore: true,
                gradeLabel: true,
                isPassed: true,
                feedback: true,
                updatedAt: true,
                gradedBy: { select: { fullName: true } }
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

    const totalSessions = training.sessions.length

    const assessments: TrainerAssessmentItem[] = training.participants.map(p => {
      const att = p.assessments[0]
      const attendedSessions = p.sessionAttendances.length
      const attendancePercentage =
        totalSessions > 0 ? Math.round((attendedSessions / totalSessions) * 100) : 0

      const finalScore =
        att?.finalScore !== null && att?.finalScore !== undefined
          ? Number(att.finalScore)
          : null

      const evaluationStatus: 'passed' | 'failed' | 'pending' =
        finalScore === null
          ? 'pending'
          : att?.isPassed
            ? 'passed'
            : 'failed'

      return {
        participantId: p.id,
        userId: p.userId,
        fullName: p.user.fullName,
        email: p.user.email,
        participantCode: p.user.participantProfile?.participantCode ?? null,
        institution: p.user.participantProfile?.institution ?? null,
        businessName: p.user.participantProfile?.businessName ?? null,
        avatarUrl: p.user.profile?.avatarUrl ?? null,
        attendancePercentage,
        attendedSessions,
        totalSessions,
        taskScore:
          att?.taskScore !== null && att?.taskScore !== undefined
            ? Number(att.taskScore)
            : null,
        examScore:
          att?.examScore !== null && att?.examScore !== undefined
            ? Number(att.examScore)
            : null,
        practiceScore:
          att?.practiceScore !== null && att?.practiceScore !== undefined
            ? Number(att.practiceScore)
            : null,
        finalScore,
        gradeLabel: att?.gradeLabel ?? null,
        isPassed: att ? att.isPassed : null,
        evaluationStatus,
        feedback: att?.feedback ?? null,
        gradedByName: att?.gradedBy?.fullName ?? null,
        updatedAt: att?.updatedAt ? att.updatedAt.toISOString() : null
      }
    })

    const totalParticipants = assessments.length
    const pendingCount = assessments.filter(a => a.evaluationStatus === 'pending').length
    const assessedCount = totalParticipants - pendingCount
    const passedCount = assessments.filter(a => a.evaluationStatus === 'passed').length
    const gradedScores = assessments
      .map(a => a.finalScore)
      .filter((s): s is number => s !== null)
    const averageScore =
      gradedScores.length > 0
        ? Number(
          (gradedScores.reduce((acc, v) => acc + v, 0) / gradedScores.length).toFixed(1)
        )
        : 0

    return {
      success: true,
      statusCode: 200,
      data: {
        training: {
          id: training.id,
          code: training.code,
          title: training.title,
          batchLabel: training.batchLabel,
          passingScore: training.passingScore
        },
        stats: {
          totalParticipants,
          pendingCount,
          assessedCount,
          passedCount,
          averageScore
        },
        assessments
      }
    }
  },

  async saveParticipantAssessment(
    userId: string,
    trainingId: string,
    participantId: string,
    payload: {
      taskScore: number
      examScore: number
      practiceScore: number
      feedback?: string | null
    }
  ): Promise<ServiceResult<{ participantId: string }>> {
    const training = await prisma.training.findFirst({
      where: {
        id: trainingId,
        deletedAt: null,
        instructors: { some: { trainerProfile: { userId } } }
      },
      select: { id: true, passingScore: true }
    })

    if (!training) {
      return {
        success: false,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan atau akses instruktur tidak valid.'
      }
    }

    const participant = await prisma.trainingParticipant.findFirst({
      where: { id: participantId, trainingId },
      select: { id: true, user: { select: { fullName: true } } }
    })

    if (!participant) {
      return { success: false, statusCode: 404, message: 'Peserta tidak ditemukan.' }
    }

    const actor = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true }
    })

    const taskScore = clampScore(payload.taskScore)
    const examScore = clampScore(payload.examScore)
    const practiceScore = clampScore(payload.practiceScore)
    const finalScore = Number(
      (taskScore * 0.3 + examScore * 0.3 + practiceScore * 0.4).toFixed(2)
    )
    const { isPassed, gradeLabel } = computeGrade(finalScore, training.passingScore)

    await prisma.$transaction(async tx => {
      await tx.trainingAssessment.upsert({
        where: {
          trainingId_participantId: {
            trainingId,
            participantId: participant.id
          }
        },
        update: {
          taskScore,
          examScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: isPassed ? AssessmentStatus.PASSED : AssessmentStatus.SUBMITTED,
          feedback: payload.feedback?.trim() || null,
          gradedById: userId,
          gradedAt: new Date()
        },
        create: {
          trainingId,
          participantId: participant.id,
          taskScore,
          examScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: isPassed ? AssessmentStatus.PASSED : AssessmentStatus.SUBMITTED,
          feedback: payload.feedback?.trim() || null,
          gradedById: userId,
          gradedAt: new Date()
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId,
          action: TrainingHistoryAction.ASSESSMENT_GRADED,
          newValue: {
            participantId: participant.id,
            participantName: participant.user.fullName,
            taskScore,
            examScore,
            practiceScore,
            finalScore,
            gradeLabel,
            isPassed
          },
          description: `Nilai peserta ${participant.user.fullName} (${finalScore}) diperbarui oleh pelatih.`,
          changedById: userId,
          changedByName: actor?.fullName ?? 'Pelatih'
        }
      })
    })

    return {
      success: true,
      statusCode: 200,
      message: 'Nilai peserta berhasil disimpan.',
      data: { participantId: participant.id }
    }
  }
}
