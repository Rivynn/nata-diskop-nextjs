import {
  ParticipantAttendanceStatus,
  RegistrationStatus,
  SessionAttendanceStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type ParticipantCertificateItem = {
  id: string
  publicId: string
  certificateNumber: string
  status: 'ISSUED' | 'DRAFT' | 'REVOKED'
  issuedAt: string | null
  expiresAt: string | null
  revokedAt: string | null
  revokedReason: string | null
  fileUrl: string | null
  printUrl: string
  verifyUrl: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  categoryName: string | null
  method: string
  startDate: string | null
  endDate: string | null
  finalScore: number | null
  gradeLabel: string | null
  issuedByName: string | null
}

export type ParticipantTrainingCertificateDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    categoryName: string | null
    status: string
    startDate: string | null
    endDate: string | null
    passingScore: number
    assessmentEnabled: boolean
    certificateEnabled: boolean
    certificateNote: string | null
  }
  participant: {
    participantId: string
    fullName: string
    attendanceStatus: ParticipantAttendanceStatus
    totalSessions: number
    attendedSessions: number
    attendanceRatePercent: number
  }
  assessment: {
    finalScore: number | null
    gradeLabel: string | null
    status: string | null
    isPassed: boolean
  } | null
  certificate: ParticipantCertificateItem | null
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

function mapCertificate(
  c: {
    id: string
    publicId: string
    certificateNumber: string
    status: 'ISSUED' | 'DRAFT' | 'REVOKED'
    issuedAt: Date | null
    expiresAt: Date | null
    revokedAt: Date | null
    revokedReason: string | null
    fileUrl: string | null
    training: {
      id: string
      code: string
      title: string
      batchLabel: string | null
      method: string
      startDate: Date | null
      endDate: Date | null
      category: { name: string } | null
    }
    assessment: {
      finalScore: unknown
      gradeLabel: string | null
    } | null
    issuedBy: {
      fullName: string
    } | null
  }
): ParticipantCertificateItem {
  return {
    id: c.id,
    publicId: c.publicId,
    certificateNumber: c.certificateNumber,
    status: c.status,
    issuedAt: c.issuedAt ? c.issuedAt.toISOString() : null,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    revokedAt: c.revokedAt ? c.revokedAt.toISOString() : null,
    revokedReason: c.revokedReason,
    fileUrl: c.fileUrl,
    printUrl: `/api/certificates/${encodeURIComponent(c.id)}/print`,
    verifyUrl: `/verify/certificate/${encodeURIComponent(c.publicId || c.certificateNumber)}`,
    trainingId: c.training.id,
    trainingCode: c.training.code,
    trainingTitle: c.training.title,
    batchLabel: c.training.batchLabel,
    categoryName: c.training.category?.name ?? null,
    method: c.training.method,
    startDate: c.training.startDate ? c.training.startDate.toISOString() : null,
    endDate: c.training.endDate ? c.training.endDate.toISOString() : null,
    finalScore:
      c.assessment?.finalScore !== null && c.assessment?.finalScore !== undefined
        ? Number(c.assessment.finalScore)
        : null,
    gradeLabel: c.assessment?.gradeLabel ?? null,
    issuedByName: c.issuedBy?.fullName ?? null
  }
}

export const ParticipantCertificateService = {
  async listByUserId(userId: string): Promise<ServiceResult<ParticipantCertificateItem[]>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    const certs = await prisma.trainingCertificate.findMany({
      where: {
        participant: {
          userId: cleanUserId
        },
        training: {
          deletedAt: null
        }
      },
      orderBy: [{ issuedAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        publicId: true,
        certificateNumber: true,
        status: true,
        issuedAt: true,
        expiresAt: true,
        revokedAt: true,
        revokedReason: true,
        fileUrl: true,
        training: {
          select: {
            id: true,
            code: true,
            title: true,
            batchLabel: true,
            method: true,
            startDate: true,
            endDate: true,
            category: {
              select: { name: true }
            }
          }
        },
        assessment: {
          select: {
            finalScore: true,
            gradeLabel: true
          }
        },
        issuedBy: {
          select: {
            fullName: true
          }
        }
      }
    })

    return {
      success: true,
      statusCode: 200,
      data: certs.map(mapCertificate)
    }
  },

  async getForTraining(
    userId: string,
    trainingId: string
  ): Promise<ServiceResult<ParticipantTrainingCertificateDTO>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''
    const cleanTrainingId = typeof trainingId === 'string' ? trainingId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    if (!cleanTrainingId) {
      return { success: false, statusCode: 400, message: 'ID pelatihan tidak valid.' }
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
      return { success: false, statusCode: 404, message: 'Pelatihan tidak ditemukan.' }
    }

    const [participant, registration] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId: cleanUserId
          }
        },
        include: {
          user: { select: { fullName: true } },
          sessionAttendances: {
            select: { sessionId: true, status: true }
          },
          assessments: {
            orderBy: [{ gradedAt: 'desc' }, { updatedAt: 'desc' }],
            take: 1
          },
          certificates: {
            orderBy: [{ issuedAt: 'desc' }, { createdAt: 'desc' }],
            take: 1,
            select: {
              id: true,
              publicId: true,
              certificateNumber: true,
              status: true,
              issuedAt: true,
              expiresAt: true,
              revokedAt: true,
              revokedReason: true,
              fileUrl: true,
              assessment: {
                select: {
                  finalScore: true,
                  gradeLabel: true
                }
              },
              issuedBy: {
                select: {
                  fullName: true
                }
              }
            }
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: training.id,
            userId: cleanUserId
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
        success: false,
        statusCode: 403,
        message: 'Kamu belum memiliki akses ke halaman sertifikat pelatihan ini.'
      }
    }

    const attendedIds = new Set(
      participant.sessionAttendances
        .filter(
          a =>
            a.status === SessionAttendanceStatus.PRESENT ||
            a.status === SessionAttendanceStatus.LATE
        )
        .map(a => a.sessionId)
    )

    const totalSessions = training.sessions.length
    const attendedSessions = training.sessions.filter(s => attendedIds.has(s.id)).length
    const attendanceRatePercent =
      totalSessions > 0 ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100)) : 0

    const latestAssessment = participant.assessments[0] ?? null
    const rawCert = participant.certificates[0] ?? null

    const mappedCert = rawCert
      ? mapCertificate({
        ...rawCert,
        training: {
          id: training.id,
          code: training.code,
          title: training.title,
          batchLabel: training.batchLabel,
          method: training.method,
          startDate: training.startDate,
          endDate: training.endDate,
          category: training.category
        }
      })
      : null

    return {
      success: true,
      statusCode: 200,
      data: {
        training: {
          id: training.id,
          code: training.code,
          title: training.title,
          batchLabel: training.batchLabel,
          categoryName: training.category?.name ?? null,
          status: training.status,
          startDate: training.startDate ? training.startDate.toISOString() : null,
          endDate: training.endDate ? training.endDate.toISOString() : null,
          passingScore: training.passingScore,
          assessmentEnabled: training.assessmentEnabled,
          certificateEnabled: training.certificateEnabled,
          certificateNote: training.certificateNote
        },
        participant: {
          participantId: participant.id,
          fullName: participant.user.fullName,
          attendanceStatus: participant.attendanceStatus,
          totalSessions,
          attendedSessions,
          attendanceRatePercent
        },
        assessment: latestAssessment
          ? {
            finalScore:
              latestAssessment.finalScore !== null && latestAssessment.finalScore !== undefined
                ? Number(latestAssessment.finalScore)
                : null,
            gradeLabel: latestAssessment.gradeLabel,
            status: latestAssessment.status,
            isPassed: latestAssessment.isPassed
          }
          : null,
        certificate: mappedCert
      }
    }
  }
}
