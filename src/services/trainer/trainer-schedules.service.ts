// src/services/trainer-schedules.service.ts
import { prisma } from '@/libs/prisma'

export interface TrainerScheduleMaterialItem {
  id: string
  order: number
  type: string
  title: string
  startTime: string
  endTime: string
  durationMinutes: number
  instructorName: string | null
}

export interface TrainerScheduleItem {
  id: string
  sessionNumber: number
  title: string
  description: string | null
  sessionDate: string
  timeRangeLabel: string | null
  totalDurationMinutes: number
  location: string | null
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED' | string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  trainingMethod: string
  instructorRole: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  participantCount: number
  attendanceCount: number
  materials: TrainerScheduleMaterialItem[]
}

export class TrainerSchedulesService {
  static async getSchedulesByUserId(userId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        trainingAssignments: {
          where: {
            training: {
              deletedAt: null
            }
          },
          orderBy: {
            assignedAt: 'desc'
          },
          select: {
            role: true,
            isLead: true,
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true,
                method: true,
                _count: {
                  select: {
                    participants: true
                  }
                },
                sessions: {
                  orderBy: {
                    sessionDate: 'asc'
                  },
                  select: {
                    id: true,
                    sessionNumber: true,
                    title: true,
                    description: true,
                    sessionDate: true,
                    location: true,
                    status: true,
                    _count: {
                      select: {
                        attendances: true
                      }
                    },
                    materials: {
                      orderBy: {
                        order: 'asc'
                      },
                      select: {
                        id: true,
                        order: true,
                        type: true,
                        title: true,
                        startTime: true,
                        endTime: true,
                        durationMinutes: true,
                        instructorName: true
                      }
                    }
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
        success: false as const,
        statusCode: 403,
        message: 'Akses ditolak. Profil instruktur tidak ditemukan.'
      }
    }

    const courses: Array<{ id: string; code: string; title: string }> = []
    const schedules: TrainerScheduleItem[] = []

    for (const assignment of trainerProfile.trainingAssignments) {
      const { training, role, isLead } = assignment

      courses.push({
        id: training.id,
        code: training.code,
        title: training.title
      })

      for (const session of training.sessions) {
        const sortedMaterials = [...session.materials].sort((a, b) => a.order - b.order)
        const firstStart = sortedMaterials[0]?.startTime || null
        const lastEnd = sortedMaterials[sortedMaterials.length - 1]?.endTime || null
        const timeRangeLabel =
          firstStart && lastEnd ? `${firstStart} – ${lastEnd}` : firstStart || null

        const totalDurationMinutes = sortedMaterials.reduce(
          (sum, m) => sum + (m.durationMinutes || 0),
          0
        )

        schedules.push({
          id: session.id,
          sessionNumber: session.sessionNumber,
          title: session.title,
          description: session.description,
          sessionDate: session.sessionDate.toISOString(),
          timeRangeLabel,
          totalDurationMinutes,
          location: session.location,
          status: session.status,
          trainingId: training.id,
          trainingCode: training.code,
          trainingTitle: training.title,
          batchLabel: training.batchLabel,
          trainingMethod: training.method,
          instructorRole: role,
          isLead,
          participantCount: training._count.participants,
          attendanceCount: session._count.attendances,
          materials: sortedMaterials
        })
      }
    }

    const summary = {
      totalSessions: schedules.length,
      ongoingSessions: schedules.filter(s => s.status === 'ONGOING').length,
      scheduledSessions: schedules.filter(s => s.status === 'SCHEDULED').length,
      completedSessions: schedules.filter(s => s.status === 'COMPLETED').length
    }

    return {
      success: true as const,
      statusCode: 200,
      data: {
        summary,
        courses,
        schedules
      }
    }
  }
}
