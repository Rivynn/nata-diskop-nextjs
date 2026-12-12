import {
  ParticipantAttendanceStatus,
  RegistrationStatus,
  SessionAttendanceStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type AssessmentItemDTO = {
  id: string
  attendanceScore: number | null
  taskScore: number | null
  autoTaskScore: number | null
  manualTaskScore: number | null
  examScore: number | null
  practiceScore: number | null
  finalScore: number | null
  manualFinalScore: number | null
  finalScoreSource: 'AUTO' | 'MANUAL'
  manualOverrideReason: string | null
  gradeLabel: string | null
  status: string
  isPassed: boolean
  feedback: string | null
  gradedAt: string | null
  updatedAt: string
  certificate: {
    id: string
    certificateNumber: string
    status: string
    issuedAt: string
    fileUrl: string | null
    fileName: string | null
  } | null
}

export type ParticipantAssessmentsPageDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    categoryName: string | null
    passingScore: number
    assessmentEnabled: boolean
    certificateEnabled: boolean
  }
  participant: {
    participantId: string
    attendanceStatus: ParticipantAttendanceStatus
    totalSessions: number
    attendedSessions: number
    attendanceRatePercent: number
  }
  latestAssessment: AssessmentItemDTO | null
  assessments: AssessmentItemDTO[]
  certificate: {
    hasCertificate: boolean
    status: string | null
    certificateNumber: string | null
    issuedAt: string | null
    fileUrl: string | null
    fileName: string | null
  }
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const num = Number(value)

  return Number.isFinite(num) ? num : null
}

export const ParticipantAssessmentsService = {
  async getAssessmentsForUser(userId: string, trainingId: string) {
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
        category: { select: { name: true } },
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          select: { id: true }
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
        },
        include: {
          sessionAttendances: {
            select: {
              sessionId: true,
              status: true
            }
          },
          assessments: {
            orderBy: [{ gradedAt: 'desc' }, { updatedAt: 'desc' }],
            include: {
              certificate: {
                select: {
                  id: true,
                  certificateNumber: true,
                  status: true,
                  issuedAt: true,
                  fileUrl: true,
                  fileName: true
                }
              }
            }
          },
          certificates: {
            orderBy: { issuedAt: 'desc' },
            take: 1,
            select: {
              id: true,
              certificateNumber: true,
              status: true,
              issuedAt: true,
              fileUrl: true,
              fileName: true
            }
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
        message: 'Kamu belum memiliki akses untuk melihat nilai pelatihan ini.',
        data: undefined
      }
    }

    const attendedSessionIds = new Set(
      participant.sessionAttendances
        .filter(
          a =>
            a.status === SessionAttendanceStatus.PRESENT ||
            a.status === SessionAttendanceStatus.LATE
        )
        .map(a => a.sessionId)
    )

    const totalSessions = training.sessions.length
    const attendedSessions = training.sessions.filter(s => attendedSessionIds.has(s.id)).length
    const attendanceRatePercent =
      totalSessions > 0 ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100)) : 0

    const assessments: AssessmentItemDTO[] = participant.assessments.map(a => ({
      id: a.id,
      attendanceScore: toNumberOrNull(a.attendanceScore),
      taskScore: toNumberOrNull(a.taskScore),
      autoTaskScore: toNumberOrNull(a.autoTaskScore),
      manualTaskScore: toNumberOrNull(a.manualTaskScore),
      examScore: toNumberOrNull(a.examScore),
      practiceScore: toNumberOrNull(a.practiceScore),
      finalScore: toNumberOrNull(a.finalScore),
      manualFinalScore: toNumberOrNull(a.manualFinalScore),
      finalScoreSource: a.finalScoreSource === 'MANUAL' ? 'MANUAL' : 'AUTO',
      manualOverrideReason: a.manualOverrideReason ?? null,
      gradeLabel: a.gradeLabel,
      status: a.status,
      isPassed: a.isPassed,
      feedback: a.feedback,
      gradedAt: a.gradedAt ? a.gradedAt.toISOString() : null,
      updatedAt: a.updatedAt.toISOString(),
      certificate: a.certificate
        ? {
          id: a.certificate.id,
          certificateNumber: a.certificate.certificateNumber,
          status: a.certificate.status,
          issuedAt: a.certificate.issuedAt.toISOString(),
          fileUrl: a.certificate.fileUrl,
          fileName: a.certificate.fileName
        }
        : null
    }))

    const latestCert = participant.certificates?.[0] ?? assessments[0]?.certificate ?? null

    const data: ParticipantAssessmentsPageDTO = {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        categoryName: training.category?.name ?? null,
        passingScore: training.passingScore,
        assessmentEnabled: training.assessmentEnabled,
        certificateEnabled: training.certificateEnabled
      },
      participant: {
        participantId: participant.id,
        attendanceStatus: participant.attendanceStatus,
        totalSessions,
        attendedSessions,
        attendanceRatePercent
      },
      latestAssessment: assessments[0] ?? null,
      assessments,
      certificate: {
        hasCertificate: Boolean(latestCert),
        status: latestCert?.status ?? null,
        certificateNumber: latestCert?.certificateNumber ?? null,
        issuedAt: latestCert?.issuedAt ? latestCert.issuedAt.toISOString() : null,
        fileUrl: latestCert?.fileUrl ?? null,
        fileName: latestCert?.fileName ?? null
      }
    }

    return {
      success: true as const,
      statusCode: 200,
      message: 'Data nilai dan kelulusan berhasil dimuat.',
      data
    }
  }
}
