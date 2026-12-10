import {
  AuditAction,
  EvaluatorSource,
  ParticipantAttendanceStatus,
  RegistrationStatus,
  TrainingStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type InstructorEvaluationItemDTO = {
  trainerProfileId: string
  userId: string
  fullName: string
  role: string
  isLead: boolean
  roleNote: string | null
  specialization: string | null
  position: string | null
  institution: string | null
  avatarUrl: string | null
  existingRating: {
    id: string
    rating: number
    title: string | null
    comment: string | null
    updatedAt: string
  } | null
}

export type ParticipantEvaluationsPageDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    status: TrainingStatus
    isCompleted: boolean
    canEvaluate: boolean
  }
  instructors: InstructorEvaluationItemDTO[]
}

export const ParticipantEvaluationsService = {
  async getEvaluationsForUser(userId: string, trainingId: string) {
    const cleanTrainingId = trainingId.trim()
    if (!cleanTrainingId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan tidak valid.',
        data: undefined
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: cleanTrainingId,
        deletedAt: null
      },
      include: {
        instructors: {
          orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
          include: {
            trainerProfile: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    deletedAt: true,
                    profile: {
                      select: { avatarUrl: true }
                    }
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
        success: false as const,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan.',
        data: undefined
      }
    }

    const [participant, registration] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId
          }
        }
      })
    ])

    const isRejectedOrCancelled =
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED ||
      participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

    const hasAccess =
      Boolean(participant) &&
      !isRejectedOrCancelled &&
      (!registration || registration.registrationStatus === RegistrationStatus.APPROVED)

    if (!participant || !hasAccess) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Kamu belum memiliki akses untuk halaman evaluasi pelatihan ini.',
        data: undefined
      }
    }

    const activeInstructors = training.instructors.filter(rel => !rel.trainerProfile.user.deletedAt)
    const trainerProfileIds = activeInstructors.map(rel => rel.trainerProfile.id)

    const existingRatings =
      trainerProfileIds.length > 0
        ? await prisma.trainerRating.findMany({
          where: {
            trainingId: training.id,
            reviewerId: userId,
            evaluatorSource: EvaluatorSource.PARTICIPANT,
            trainerProfileId: { in: trainerProfileIds }
          },
          orderBy: { updatedAt: 'desc' }
        })
        : []

    const ratingMap = new Map(existingRatings.map(r => [r.trainerProfileId, r]))

    const isCompleted = training.status === TrainingStatus.COMPLETED
    const canEvaluate = isCompleted

    const instructors: InstructorEvaluationItemDTO[] = activeInstructors.map(rel => {
      const found = ratingMap.get(rel.trainerProfile.id) ?? null

      return {
        trainerProfileId: rel.trainerProfile.id,
        userId: rel.trainerProfile.user.id,
        fullName: rel.trainerProfile.user.fullName,
        role: rel.role,
        isLead: rel.isLead,
        roleNote: rel.roleNote,
        specialization: rel.trainerProfile.specialization,
        position: rel.trainerProfile.position,
        institution: rel.trainerProfile.institution,
        avatarUrl: rel.trainerProfile.user.profile?.avatarUrl ?? null,
        existingRating: found
          ? {
            id: found.id,
            rating: found.rating,
            title: found.title,
            comment: found.comment,
            updatedAt: found.updatedAt.toISOString()
          }
          : null
      }
    })

    const data: ParticipantEvaluationsPageDTO = {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        status: training.status,
        isCompleted,
        canEvaluate
      },
      instructors
    }

    return {
      success: true as const,
      statusCode: 200,
      message: 'Data evaluasi instruktur berhasil dimuat.',
      data
    }
  },

  async submitEvaluation(
    userId: string,
    trainingId: string,
    payload: {
      trainerProfileId: string
      rating: number
      title?: string | null
      comment?: string | null
    }
  ) {
    const cleanTrainingId = trainingId.trim()
    const cleanTrainerId = (payload.trainerProfileId ?? '').trim()
    const ratingValue = Math.round(Number(payload.rating))

    if (!cleanTrainingId || !cleanTrainerId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Data pelatihan atau instruktur tidak valid.',
        data: undefined
      }
    }

    if (!Number.isFinite(ratingValue) || ratingValue < 1 || ratingValue > 5) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Nilai rating harus berada di rentang 1 sampai 5 bintang.',
        data: undefined
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: cleanTrainingId,
        deletedAt: null
      },
      include: {
        instructors: {
          where: { trainerProfileId: cleanTrainerId },
          include: {
            trainerProfile: {
              include: {
                user: { select: { fullName: true, deletedAt: true } }
              }
            }
          }
        }
      }
    })

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan.',
        data: undefined
      }
    }

    // Aturan utama: hanya boleh mengisi evaluasi setelah pelatihan selesai
    if (training.status !== TrainingStatus.COMPLETED) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'Evaluasi instruktur baru dapat diisi setelah pelatihan dinyatakan selesai.',
        data: undefined
      }
    }

    const assignedInstructor = training.instructors[0]
    if (!assignedInstructor || assignedInstructor.trainerProfile.user.deletedAt) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Instruktur tidak terdaftar pada pelatihan ini.',
        data: undefined
      }
    }

    const [participant, registration, reviewerUser] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId
          }
        }
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { fullName: true, username: true, email: true }
      })
    ])

    const isRejectedOrCancelled =
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED ||
      participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

    if (!participant || isRejectedOrCancelled) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Kamu tidak memiliki hak untuk mengisi evaluasi pelatihan ini.',
        data: undefined
      }
    }

    const cleanTitle = payload.title?.trim() ? payload.title.trim().slice(0, 180) : null
    const cleanComment = payload.comment?.trim() ? payload.comment.trim() : null
    const actorName =
      reviewerUser?.fullName || reviewerUser?.username || reviewerUser?.email || userId

    const saved = await prisma.$transaction(async tx => {
      const existing = await tx.trainerRating.findFirst({
        where: {
          trainingId: training.id,
          trainerProfileId: cleanTrainerId,
          reviewerId: userId,
          evaluatorSource: EvaluatorSource.PARTICIPANT
        }
      })

      const record = existing
        ? await tx.trainerRating.update({
          where: { id: existing.id },
          data: {
            rating: ratingValue,
            title: cleanTitle,
            comment: cleanComment,
            isVisible: true
          }
        })
        : await tx.trainerRating.create({
          data: {
            trainerProfileId: cleanTrainerId,
            reviewerId: userId,
            evaluatorSource: EvaluatorSource.PARTICIPANT,
            trainingId: training.id,
            rating: ratingValue,
            title: cleanTitle,
            comment: cleanComment,
            isVisible: true
          }
        })

      // Hitung ulang rata-rata & jumlah ulasan instruktur dari data yang tampil
      const stats = await tx.trainerRating.aggregate({
        where: {
          trainerProfileId: cleanTrainerId,
          isVisible: true
        },
        _avg: { rating: true },
        _count: { id: true }
      })

      const avgRating = stats._avg.rating ? Number(stats._avg.rating.toFixed(2)) : 0

      await tx.trainerProfile.update({
        where: { id: cleanTrainerId },
        data: {
          rating: avgRating,
          totalReviews: stats._count.id
        }
      })

      await tx.activityLog.create({
        data: {
          userId,
          actorName,
          activity: 'Evaluasi Instruktur Pelatihan',
          action: existing
            ? 'PARTICIPANT_TRAINER_EVALUATION_UPDATED'
            : 'PARTICIPANT_TRAINER_EVALUATION_SUBMITTED',
          auditAction: existing ? AuditAction.UPDATE : AuditAction.CREATE,
          module: 'participant_evaluations',
          description: `Peserta ${actorName} mengirim evaluasi (${ratingValue}/5) untuk instruktur ${assignedInstructor.trainerProfile.user.fullName} pada pelatihan "${training.title}".`,
          status: 'success',
          targetType: 'TrainerRating',
          targetId: record.id,
          targetName: assignedInstructor.trainerProfile.user.fullName,
          metadata: {
            trainingId: training.id,
            trainerProfileId: cleanTrainerId,
            rating: ratingValue
          }
        }
      })

      return record
    })

    return {
      success: true as const,
      statusCode: 200,
      message: 'Evaluasi instruktur berhasil disimpan.',
      data: {
        id: saved.id,
        rating: saved.rating
      }
    }
  }
}
