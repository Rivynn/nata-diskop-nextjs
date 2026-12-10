import { prisma } from '@/libs/prisma'

export type ParticipantHistoryItem = {
  participantId: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  categoryName: string | null
  method: string
  level: string
  trainingStatus: string
  attendanceStatus: string
  startDate: string | null
  endDate: string | null
  joinedAt: string
  totalSessions: number
  attendedSessions: number
  attendanceRate: number
  leadTrainerName: string | null
  finalScore: number | null
  gradeLabel: string | null
  isPassed: boolean | null
  assessmentStatus: string | null
  feedback: string | null
  certificateNumber: string | null
  certificateStatus: 'ISSUED' | 'DRAFT' | 'REVOKED' | null
  certificateIssuedAt: string | null
  certificateFileUrl: string | null
}

export type ParticipantHistoryPayload = {
  summary: {
    totalCompleted: number
    passedCount: number
    certificatesIssued: number
    averageScore: number | null
  }
  items: ParticipantHistoryItem[]
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

export const ParticipantHistoryService = {
  async listByUserId(userId: string): Promise<ServiceResult<ParticipantHistoryPayload>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    const rows = await prisma.trainingParticipant.findMany({
      where: {
        userId: cleanUserId,
        training: {
          deletedAt: null
        },
        OR: [
          { training: { status: { in: ['COMPLETED', 'CANCELLED'] } } },
          { attendanceStatus: { in: ['COMPLETED', 'ATTENDED', 'ABSENT', 'CANCELLED'] } },
          { certificates: { some: {} } },
          { assessments: { some: { status: { in: ['PASSED', 'FAILED', 'SUBMITTED'] } } } }
        ]
      },
      orderBy: [{ training: { endDate: 'desc' } }, { joinedAt: 'desc' }],
      select: {
        id: true,
        attendanceStatus: true,
        joinedAt: true,
        sessionAttendances: {
          where: {
            status: { in: ['PRESENT', 'LATE', 'EXCUSED'] }
          },
          select: { id: true }
        },
        assessments: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
          select: {
            finalScore: true,
            gradeLabel: true,
            isPassed: true,
            status: true,
            feedback: true
          }
        },
        certificates: {
          orderBy: { issuedAt: 'desc' },
          take: 1,
          select: {
            certificateNumber: true,
            status: true,
            issuedAt: true,
            fileUrl: true
          }
        },
        training: {
          select: {
            id: true,
            code: true,
            title: true,
            batchLabel: true,
            method: true,
            level: true,
            status: true,
            startDate: true,
            endDate: true,
            category: {
              select: { name: true }
            },
            sessions: {
              where: { status: { not: 'CANCELLED' } },
              select: { id: true }
            },
            instructors: {
              orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
              take: 1,
              select: {
                trainerProfile: {
                  select: {
                    user: { select: { fullName: true } }
                  }
                }
              }
            }
          }
        }
      }
    })

    const items: ParticipantHistoryItem[] = rows.map(r => {
      const totalSessions = r.training.sessions.length
      const attendedSessions = r.sessionAttendances.length
      const attendanceRate =
        totalSessions > 0 ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100)) : 0

      const assessment = r.assessments[0] ?? null
      const certificate = r.certificates[0] ?? null
      const leadTrainer = r.training.instructors[0]?.trainerProfile.user.fullName ?? null

      return {
        participantId: r.id,
        trainingId: r.training.id,
        trainingCode: r.training.code,
        trainingTitle: r.training.title,
        batchLabel: r.training.batchLabel,
        categoryName: r.training.category?.name ?? null,
        method: r.training.method,
        level: r.training.level,
        trainingStatus: r.training.status,
        attendanceStatus: r.attendanceStatus,
        startDate: r.training.startDate ? r.training.startDate.toISOString() : null,
        endDate: r.training.endDate ? r.training.endDate.toISOString() : null,
        joinedAt: r.joinedAt.toISOString(),
        totalSessions,
        attendedSessions,
        attendanceRate,
        leadTrainerName: leadTrainer,
        finalScore: assessment?.finalScore != null ? Number(assessment.finalScore) : null,
        gradeLabel: assessment?.gradeLabel ?? null,
        isPassed: assessment ? assessment.isPassed : null,
        assessmentStatus: assessment?.status ?? null,
        feedback: assessment?.feedback ?? null,
        certificateNumber: certificate?.certificateNumber ?? null,
        certificateStatus: certificate?.status ?? null,
        certificateIssuedAt: certificate?.issuedAt ? certificate.issuedAt.toISOString() : null,
        certificateFileUrl: certificate?.fileUrl ?? null
      }
    })

    const scoredItems = items.filter(i => i.finalScore !== null)
    const averageScore =
      scoredItems.length > 0
        ? Number(
          (
            scoredItems.reduce((acc, cur) => acc + (cur.finalScore ?? 0), 0) /
            scoredItems.length
          ).toFixed(1)
        )
        : null

    const summary = {
      totalCompleted: items.length,
      passedCount: items.filter(i => i.isPassed === true || i.attendanceStatus === 'COMPLETED').length,
      certificatesIssued: items.filter(i => i.certificateStatus === 'ISSUED').length,
      averageScore
    }

    return {
      success: true,
      statusCode: 200,
      data: {
        summary,
        items
      }
    }
  }
}
