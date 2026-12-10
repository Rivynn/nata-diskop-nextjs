import { prisma } from '@/libs/prisma'
import { ActivityLogService } from '@/services/activity-log.service'
import { NotificationService } from '@/services/notification.service'
import {
  AssessmentStatus,
  ParticipantAttendanceStatus,
  TrainingHistoryAction,
  type CertificateStatus,
  type TrainingStatus
} from '@/generated/prisma/client'

export type TrainerTrainingParticipantItem = {
  id: string
  userId: string
  fullName: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
  participantCode: string | null
  institution: string | null
  businessName: string | null
  businessField: string | null
  verificationStatus: string | null
  attendanceStatus: ParticipantAttendanceStatus
  joinedAt: string
  attendedSessionsCount: number
  totalSessionsCount: number
  taskScore: number | null
  examScore: number | null
  practiceScore: number | null
  finalScore: number | null
  gradeLabel: string | null
  isPassed: boolean | null
  assessmentFeedback: string | null
  certificateNumber: string | null
  certificateStatus: CertificateStatus | null
}

export type TrainerTrainingParticipantsPayload = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    status: TrainingStatus
    quota: number
    passingScore: number
  }
  summary: {
    totalParticipants: number
    attendedOrCompleted: number
    passedCount: number
    issuedCertificatesCount: number
  }
  participants: TrainerTrainingParticipantItem[]
}

export type UpdateParticipantInput = {
  attendanceStatus?: ParticipantAttendanceStatus
  taskScore?: number | null
  examScore?: number | null
  practiceScore?: number | null
  feedback?: string | null
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

const computeGrade = (score: number, passingScore: number) => {
  const isPassed = score >= passingScore
  const gradeLabel =
    score >= 85 ? 'A' : score >= 75 ? 'B' : score >= 65 ? 'C' : 'D'

  return { isPassed, gradeLabel }
}

const clampScore = (val: unknown) => {
  const num = Number(val ?? 0)
  if (Number.isNaN(num)) return 0
  return Math.min(100, Math.max(0, num))
}

async function verifyInstructorAccess(userId: string, trainingId: string) {
  return prisma.training.findFirst({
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
      title: true,
      passingScore: true
    }
  })
}

export const TrainerTrainingParticipantsService = {
  async getParticipantsByUserAndTrainingId(
    userId: string,
    trainingId: string
  ): Promise<ServiceResult<TrainerTrainingParticipantsPayload>> {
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
        status: true,
        quota: true,
        passingScore: true,
        sessions: { select: { id: true } },
        participants: {
          orderBy: { joinedAt: 'asc' },
          select: {
            id: true,
            userId: true,
            attendanceStatus: true,
            joinedAt: true,
            user: {
              select: {
                fullName: true,
                email: true,
                profile: {
                  select: { phone: true, avatarUrl: true }
                },
                participantProfile: {
                  select: {
                    participantCode: true,
                    institution: true,
                    businessName: true,
                    businessField: true,
                    verificationStatus: true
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
                feedback: true
              }
            },
            certificates: {
              take: 1,
              orderBy: { issuedAt: 'desc' },
              select: {
                certificateNumber: true,
                status: true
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
        message: 'Pelatihan tidak ditemukan atau Anda tidak terdaftar sebagai instruktur.'
      }
    }

    const totalSessionsCount = training.sessions.length

    const participants: TrainerTrainingParticipantItem[] = training.participants.map(tp => {
      const latestAssessment = tp.assessments[0]
      const latestCert = tp.certificates[0]

      return {
        id: tp.id,
        userId: tp.userId,
        fullName: tp.user.fullName,
        email: tp.user.email,
        phone: tp.user.profile?.phone ?? null,
        avatarUrl: tp.user.profile?.avatarUrl ?? null,
        participantCode: tp.user.participantProfile?.participantCode ?? null,
        institution: tp.user.participantProfile?.institution ?? null,
        businessName: tp.user.participantProfile?.businessName ?? null,
        businessField: tp.user.participantProfile?.businessField ?? null,
        verificationStatus: tp.user.participantProfile?.verificationStatus ?? null,
        attendanceStatus: tp.attendanceStatus,
        joinedAt: tp.joinedAt.toISOString(),
        attendedSessionsCount: tp.sessionAttendances.length,
        totalSessionsCount,
        taskScore:
          latestAssessment?.taskScore !== null && latestAssessment?.taskScore !== undefined
            ? Number(latestAssessment.taskScore)
            : null,
        examScore:
          latestAssessment?.examScore !== null && latestAssessment?.examScore !== undefined
            ? Number(latestAssessment.examScore)
            : null,
        practiceScore:
          latestAssessment?.practiceScore !== null && latestAssessment?.practiceScore !== undefined
            ? Number(latestAssessment.practiceScore)
            : null,
        finalScore:
          latestAssessment?.finalScore !== null && latestAssessment?.finalScore !== undefined
            ? Number(latestAssessment.finalScore)
            : null,
        gradeLabel: latestAssessment?.gradeLabel ?? null,
        isPassed: latestAssessment ? latestAssessment.isPassed : null,
        assessmentFeedback: latestAssessment?.feedback ?? null,
        certificateNumber: latestCert?.certificateNumber ?? null,
        certificateStatus: latestCert?.status ?? null
      }
    })

    const attendedOrCompleted = participants.filter(
      p => p.attendanceStatus === 'ATTENDED' || p.attendanceStatus === 'COMPLETED'
    ).length
    const passedCount = participants.filter(p => p.isPassed === true).length
    const issuedCertificatesCount = participants.filter(
      p => p.certificateStatus === 'ISSUED'
    ).length

    return {
      success: true,
      statusCode: 200,
      data: {
        training: {
          id: training.id,
          code: training.code,
          title: training.title,
          batchLabel: training.batchLabel,
          status: training.status,
          quota: training.quota,
          passingScore: training.passingScore
        },
        summary: {
          totalParticipants: participants.length,
          attendedOrCompleted,
          passedCount,
          issuedCertificatesCount
        },
        participants
      }
    }
  },

  async updateParticipant(
    userId: string,
    trainingId: string,
    participantId: string,
    payload: UpdateParticipantInput
  ): Promise<ServiceResult<{ id: string }>> {
    const training = await verifyInstructorAccess(userId, trainingId)
    if (!training) {
      return {
        success: false,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan atau akses instruktur tidak valid.'
      }
    }

    const participant = await prisma.trainingParticipant.findFirst({
      where: { id: participantId, trainingId },
      select: {
        id: true,
        userId: true,
        attendanceStatus: true,
        user: { select: { fullName: true } }
      }
    })

    if (!participant) {
      return { success: false, statusCode: 404, message: 'Peserta tidak ditemukan.' }
    }

    const actor = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true }
    })

    const hasAttendanceUpdate =
      Boolean(payload.attendanceStatus) &&
      Object.values(ParticipantAttendanceStatus).includes(
        payload.attendanceStatus as ParticipantAttendanceStatus
      )

    const hasScoreInput =
      payload.taskScore !== undefined ||
      payload.examScore !== undefined ||
      payload.practiceScore !== undefined ||
      payload.feedback !== undefined

    if (!hasAttendanceUpdate && !hasScoreInput) {
      return {
        success: false,
        statusCode: 400,
        message: 'Tidak ada perubahan status atau nilai yang dikirimkan.'
      }
    }

    let gradedSummary: {
      finalScore: number
      gradeLabel: string
      isPassed: boolean
    } | null = null

    await prisma.$transaction(async tx => {
      if (hasAttendanceUpdate && payload.attendanceStatus) {
        await tx.trainingParticipant.update({
          where: { id: participant.id },
          data: { attendanceStatus: payload.attendanceStatus }
        })
      }

      if (hasScoreInput) {
        const task = clampScore(payload.taskScore)
        const exam = clampScore(payload.examScore)
        const practice = clampScore(payload.practiceScore)
        const finalScore = Number((task * 0.3 + exam * 0.3 + practice * 0.4).toFixed(2))
        const { isPassed, gradeLabel } = computeGrade(finalScore, training.passingScore)
        gradedSummary = { finalScore, gradeLabel, isPassed }

        await tx.trainingAssessment.upsert({
          where: {
            trainingId_participantId: {
              trainingId,
              participantId: participant.id
            }
          },
          update: {
            taskScore: task,
            examScore: exam,
            practiceScore: practice,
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
            taskScore: task,
            examScore: exam,
            practiceScore: practice,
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
              finalScore,
              gradeLabel,
              isPassed
            },
            description: `Nilai evaluasi peserta ${participant.user.fullName} (${finalScore}) diperbarui oleh instruktur.`,
            changedById: userId,
            changedByName: actor?.fullName ?? 'Instruktur'
          }
        })
      }
    })

    const scoreSummary = gradedSummary as {
      finalScore: number
      gradeLabel: string
      isPassed: boolean
    } | null

    const actorName = actor?.fullName ?? 'Instruktur'
    const logDesc = scoreSummary
      ? `${actorName} menilai ${participant.user.fullName} pada "${training.title}" (Nilai: ${scoreSummary.finalScore}, Grade: ${scoreSummary.gradeLabel}).`
      : `${actorName} memperbarui status kehadiran ${participant.user.fullName} menjadi ${payload.attendanceStatus}.`

    const notifTitle = scoreSummary
      ? 'Nilai Pelatihan Dirilis'
      : 'Status Kehadiran Pelatihan Diperbarui'
    const notifSubtitle = scoreSummary
      ? `Pelatihan "${training.title}": Nilai akhir Anda ${scoreSummary.finalScore} (${scoreSummary.gradeLabel}, ${scoreSummary.isPassed ? 'Lulus' : 'Perlu Evaluasi'}).`
      : `Pelatihan "${training.title}": Status kepesertaan Anda diperbarui menjadi ${payload.attendanceStatus}.`

    void Promise.allSettled([
      ActivityLogService.record({
        userId,
        actorName,
        activity: scoreSummary ? 'Menilai Peserta Pelatihan' : 'Mengubah Status Peserta Pelatihan',
        action: 'update',
        module: 'TRAINING_ASSESSMENT',
        description: logDesc,
        targetType: 'TrainingParticipant',
        targetId: participant.id,
        targetName: `${participant.user.fullName} — ${training.title}`
      }),
      NotificationService.create({
        scope: 'USER',
        userId: participant.userId,
        category: 'ASSESSMENT',
        title: notifTitle,
        subtitle: notifSubtitle,
        href: `/participants/trainings/${trainingId}`,
        avatarIcon: scoreSummary ? 'tabler-award' : 'tabler-user-check',
        avatarColor: scoreSummary
          ? scoreSummary.isPassed
            ? 'success'
            : 'warning'
          : 'info'
      })
    ])

    return {
      success: true,
      statusCode: 200,
      message: 'Data peserta berhasil diperbarui.',
      data: { id: participant.id }
    }
  },

  async bulkUpdateParticipants(
    userId: string,
    trainingId: string,
    participantIds: string[],
    payload: UpdateParticipantInput
  ): Promise<ServiceResult<{ updatedCount: number }>> {
    const cleanIds = Array.from(new Set((participantIds ?? []).map(String).filter(Boolean)))
    if (!cleanIds.length) {
      return {
        success: false,
        statusCode: 400,
        message: 'Daftar ID peserta tidak boleh kosong.'
      }
    }

    const hasAttendanceUpdate =
      Boolean(payload.attendanceStatus) &&
      Object.values(ParticipantAttendanceStatus).includes(
        payload.attendanceStatus as ParticipantAttendanceStatus
      )

    if (!hasAttendanceUpdate || !payload.attendanceStatus) {
      return {
        success: false,
        statusCode: 400,
        message: 'Status kehadiran massal tidak valid.'
      }
    }

    const training = await verifyInstructorAccess(userId, trainingId)
    if (!training) {
      return {
        success: false,
        statusCode: 404,
        message: 'Pelatihan tidak ditemukan atau akses instruktur tidak valid.'
      }
    }

    const actor = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true }
    })

    const nextAttendanceStatus = payload.attendanceStatus

    const updatedCount = await prisma.$transaction(async tx => {
      const result = await tx.trainingParticipant.updateMany({
        where: {
          trainingId,
          id: { in: cleanIds }
        },
        data: {
          attendanceStatus: nextAttendanceStatus
        }
      })

      if (result.count > 0) {
        await tx.trainingHistory.create({
          data: {
            trainingId,
            action: TrainingHistoryAction.PARTICIPANT_STATUS_UPDATED,
            newValue: {
              participantIds: cleanIds,
              attendanceStatus: nextAttendanceStatus,
              updatedCount: result.count
            },
            description: `Status ${result.count} peserta diubah menjadi ${nextAttendanceStatus} oleh instruktur.`,
            changedById: userId,
            changedByName: actor?.fullName ?? 'Instruktur'
          }
        })
      }

      return result.count
    })

    return {
      success: true,
      statusCode: 200,
      message: `${updatedCount} peserta berhasil diperbarui.`,
      data: { updatedCount }
    }
  }
}
