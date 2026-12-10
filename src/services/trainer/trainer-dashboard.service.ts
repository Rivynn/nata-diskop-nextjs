import { prisma } from '@/libs/prisma'

export class TrainerDashboardService {
  static async getDashboardData(userId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: {
              select: {
                avatarUrl: true
              }
            }
          }
        },
        trainingAssignments: {
          where: {
            training: {
              deletedAt: null
            }
          },
          include: {
            training: {
              select: {
                id: true,
                publicId: true,
                code: true,
                title: true,
                batchLabel: true,
                status: true,
                method: true,
                startDate: true,
                endDate: true,
                quota: true,
                _count: {
                  select: {
                    participants: true
                  }
                },
                sessions: {
                  select: {
                    id: true,
                    sessionNumber: true,
                    title: true,
                    sessionDate: true,
                    location: true,
                    status: true,
                    materials: {
                      select: {
                        durationMinutes: true
                      }
                    }
                  },
                  orderBy: {
                    sessionDate: 'asc'
                  }
                }
              }
            }
          },
          orderBy: {
            assignedAt: 'desc'
          }
        },
        ratings: {
          where: {
            isVisible: true
          },
          include: {
            reviewer: {
              select: {
                fullName: true
              }
            },
            training: {
              select: {
                title: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 5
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

    const courses = trainerProfile.trainingAssignments.map(assignment => {
      const { training } = assignment
      const completedSessions = training.sessions.filter(s => s.status === 'COMPLETED').length

      const totalMinutes = training.sessions.reduce((sessionSum, session) => {
        const matMinutes = session.materials.reduce((mSum, m) => mSum + (m.durationMinutes || 0), 0)

        return sessionSum + matMinutes
      }, 0)

      return {
        id: training.id,
        publicId: training.publicId,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        status: training.status,
        method: training.method,
        startDate: training.startDate,
        endDate: training.endDate,
        quota: training.quota,
        role: assignment.role,
        isLead: assignment.isLead,
        participantCount: training._count.participants,
        completedSessions,
        totalSessions: training.sessions.length,
        totalMinutes
      }
    })

    const now = new Date()

    const upcomingSessions = trainerProfile.trainingAssignments
      .flatMap(assignment =>
        assignment.training.sessions
          .filter(session => session.status !== 'CANCELLED' && new Date(session.sessionDate) >= now)
          .map(session => ({
            id: session.id,
            trainingId: assignment.training.id,
            trainingCode: assignment.training.code,
            trainingTitle: assignment.training.title,
            sessionNumber: session.sessionNumber,
            title: session.title,
            sessionDate: session.sessionDate,
            location: session.location,
            status: session.status
          }))
      )
      .sort((a, b) => new Date(a.sessionDate).getTime() - new Date(b.sessionDate).getTime())
      .slice(0, 6)

    const ongoingTrainings = courses.filter(c => c.status === 'ONGOING').length
    const totalParticipants = courses.reduce((acc, c) => acc + c.participantCount, 0)
    const totalSessionsCount = courses.reduce((acc, c) => acc + c.totalSessions, 0)
    const completedSessionsCount = courses.reduce((acc, c) => acc + c.completedSessions, 0)

    const pendingTasks = trainerProfile.trainingAssignments.reduce((acc, assignment) => {
      const activeOrUpcomingSessions = assignment.training.sessions.filter(
        s => s.status === 'SCHEDULED' || s.status === 'ONGOING'
      ).length

      return acc + activeOrUpcomingSessions
    }, 0)

    const totalMinutesAllCourses = courses.reduce((acc, c) => acc + c.totalMinutes, 0)
    const weeklyHours = Math.floor(totalMinutesAllCourses / 60)
    const weeklyMinutes = totalMinutesAllCourses % 60

    const chartCourses = courses.slice(0, 6)

    const weeklyChartSeries =
      chartCourses.length > 0
        ? chartCourses.map(c => {
          const hrs = Number((c.totalMinutes / 60).toFixed(1))

          return hrs > 0 ? hrs : Math.max(c.totalSessions, 1)
        })
        : [1]

    const weeklyChartLabels =
      chartCourses.length > 0
        ? chartCourses.map(c => {
          const hrs = Number((c.totalMinutes / 60).toFixed(1))

          return `${c.code} (${hrs > 0 ? `${hrs}j` : `${Math.max(c.totalSessions, 1)} sesi`})`
        })
        : ['0j']

    const weeklyGrowthLabel =
      totalSessionsCount > 0
        ? `${completedSessionsCount}/${totalSessionsCount} sesi selesai`
        : `${ongoingTrainings} kelas aktif`

    return {
      success: true as const,
      statusCode: 200,
      data: {
        trainer: {
          id: trainerProfile.id,
          trainerCode: trainerProfile.trainerCode,
          fullName: trainerProfile.user.fullName,
          avatarUrl: trainerProfile.user.profile?.avatarUrl ?? null,
          isVerified: trainerProfile.isVerified,
          rating: Number(trainerProfile.rating),
          totalReviews: trainerProfile.totalReviews
        },
        stats: {
          totalTrainings: courses.length,
          ongoingTrainings,
          totalParticipants,
          pendingTasks,
          completedSessionsCount,
          totalSessionsCount,
          weeklyHours,
          weeklyMinutes,
          weeklyGrowthLabel,
          weeklyChartSeries,
          weeklyChartLabels
        },
        courses,
        upcomingSessions,
        recentRatings: trainerProfile.ratings.map(r => ({
          id: r.id,
          trainingId: r.trainingId,
          trainingTitle: r.training?.title ?? null,
          reviewerName: r.reviewer?.fullName ?? null,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          createdAt: r.createdAt
        }))
      }
    }
  }
}
