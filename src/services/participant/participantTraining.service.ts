import { prisma } from '@/libs/prisma'

export type ParticipantTrainingInstructor = {
  id: string
  fullName: string
  trainerCode: string | null
  specialization: string | null
  avatarUrl: string | null
  isLead: boolean
}

export type ParticipantTrainingItem = {
  id: string
  participantId: string
  code: string
  title: string
  batchLabel: string | null
  shortDescription: string | null
  coverUrl: string | null
  categoryName: string | null
  level: string
  method: string
  status: string
  attendanceStatus: string
  startDate: string | null
  endDate: string | null
  totalSessions: number
  attendedSessions: number
  progressPercent: number
  certificateStatus: 'ISSUED' | 'DRAFT' | 'REVOKED' | null
  certificateNumber: string | null
  finalScore: number | null
  gradeLabel: string | null
  instructors: ParticipantTrainingInstructor[]
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

export const ParticipantTrainingService = {
  async listByUserId(userId: string): Promise<ServiceResult<ParticipantTrainingItem[]>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    const participations = await prisma.trainingParticipant.findMany({
      where: {
        userId: cleanUserId,
        training: {
          deletedAt: null
        }
      },
      orderBy: [{ training: { startDate: 'desc' } }, { joinedAt: 'desc' }],
      select: {
        id: true,
        attendanceStatus: true,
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
            gradeLabel: true
          }
        },
        certificates: {
          orderBy: { issuedAt: 'desc' },
          take: 1,
          select: {
            status: true,
            certificateNumber: true
          }
        },
        training: {
          select: {
            id: true,
            code: true,
            title: true,
            batchLabel: true,
            shortDescription: true,
            coverUrl: true,
            level: true,
            method: true,
            status: true,
            startDate: true,
            endDate: true,
            category: {
              select: { name: true }
            },
            instructors: {
              orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
              select: {
                id: true,
                isLead: true,
                trainerProfile: {
                  select: {
                    trainerCode: true,
                    specialization: true,
                    user: {
                      select: {
                        fullName: true,
                        profile: {
                          select: { avatarUrl: true }
                        }
                      }
                    }
                  }
                }
              }
            },
            sessions: {
              where: {
                status: { not: 'CANCELLED' }
              },
              select: { id: true }
            }
          }
        }
      }
    })

    const data: ParticipantTrainingItem[] = participations.map(p => {
      const totalSessions = p.training.sessions.length
      const attendedSessions = p.sessionAttendances.length
      const progressPercent =
        p.training.status === 'COMPLETED' || p.attendanceStatus === 'COMPLETED'
          ? 100
          : totalSessions > 0
            ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100))
            : 0

      const assessment = p.assessments[0] ?? null
      const certificate = p.certificates[0] ?? null

      return {
        id: p.training.id,
        participantId: p.id,
        code: p.training.code,
        title: p.training.title,
        batchLabel: p.training.batchLabel,
        shortDescription: p.training.shortDescription,
        coverUrl: p.training.coverUrl,
        categoryName: p.training.category?.name ?? null,
        level: p.training.level,
        method: p.training.method,
        status: p.training.status,
        attendanceStatus: p.attendanceStatus,
        startDate: p.training.startDate ? p.training.startDate.toISOString() : null,
        endDate: p.training.endDate ? p.training.endDate.toISOString() : null,
        totalSessions,
        attendedSessions,
        progressPercent,
        certificateStatus: certificate?.status ?? null,
        certificateNumber: certificate?.certificateNumber ?? null,
        finalScore: assessment?.finalScore != null ? Number(assessment.finalScore) : null,
        gradeLabel: assessment?.gradeLabel ?? null,
        instructors: p.training.instructors.map(inst => ({
          id: inst.id,
          fullName: inst.trainerProfile.user.fullName,
          trainerCode: inst.trainerProfile.trainerCode,
          specialization: inst.trainerProfile.specialization,
          avatarUrl: inst.trainerProfile.user.profile?.avatarUrl ?? null,
          isLead: inst.isLead
        }))
      }
    })

    return {
      success: true,
      statusCode: 200,
      data
    }
  }
}
