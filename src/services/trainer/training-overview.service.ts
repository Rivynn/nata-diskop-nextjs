import { prisma } from '@/libs/prisma'

export interface TrainerTrainingOverviewData {
  training: {
    id: string
    publicId: string
    code: string
    title: string
    batchLabel: string | null
    shortDescription: string
    description: string | null
    status: 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
    method: 'OFFLINE' | 'ONLINE' | 'HYBRID'
    categoryName: string | null
    vendorName: string | null
    isCollaborative: boolean
    startDate: string | null
    endDate: string | null
    registrationStart: string | null
    registrationEnd: string | null
    quota: number
    minParticipants: number
    passingScore: number
    assessmentEnabled: boolean
    certificateEnabled: boolean
    coverUrl: string | null
    competencies: string[]
    requirements: string[]
    benefits: string[]
  }
  myAssignment: {
    role: 'HEAD' | 'INSTRUCTOR'
    isLead: boolean
    roleNote: string | null
    assignedAt: string
  }
  instructors: Array<{
    id: string
    fullName: string
    avatarUrl: string | null
    role: 'HEAD' | 'INSTRUCTOR'
    isLead: boolean
    roleNote: string | null
    specialization: string | null
  }>
  metrics: {
    totalParticipants: number
    quota: number
    totalSessions: number
    completedSessions: number
    ongoingSessions: number
    scheduledSessions: number
    totalDurationMinutes: number
    assessedCount: number
    passedCount: number
    averageScore: number | null
    issuedCertificatesCount: number
    averageRating: number | null
    totalRatings: number
  }
  highlightedSession: {
    id: string
    sessionNumber: number
    title: string
    sessionDate: string
    location: string | null
    status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    presentCount: number
    totalParticipants: number
    topics: Array<{
      id: string
      title: string
      startTime: string
      endTime: string
      instructorName: string | null
    }>
  } | null
  recentSessions: Array<{
    id: string
    sessionNumber: number
    title: string
    sessionDate: string
    location: string | null
    status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    materialsCount: number
    presentCount: number
  }>
}

const parseStringArray = (val: unknown): string[] => {
  if (!Array.isArray(val)) return []
  return val.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

export class TrainerTrainingOverviewService {
  static async getOverviewByUserAndTrainingId(userId: string, trainingId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: { id: true }
    })

    if (!trainerProfile) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Akses ditolak. Profil pelatih tidak ditemukan.'
      }
    }

    const assignment = await prisma.trainingInstructor.findUnique({
      where: {
        trainingId_trainerProfileId: {
          trainingId,
          trainerProfileId: trainerProfile.id
        }
      },
      select: {
        role: true,
        isLead: true,
        roleNote: true,
        assignedAt: true
      }
    })

    if (!assignment) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Anda tidak terdaftar sebagai pengajar pada kelas pelatihan ini.'
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: trainingId,
        deletedAt: null
      },
      select: {
        id: true,
        publicId: true,
        code: true,
        title: true,
        batchLabel: true,
        shortDescription: true,
        description: true,
        status: true,
        level: true,
        method: true,
        isCollaborative: true,
        startDate: true,
        endDate: true,
        registrationStart: true,
        registrationEnd: true,
        quota: true,
        minParticipants: true,
        passingScore: true,
        assessmentEnabled: true,
        certificateEnabled: true,
        coverUrl: true,
        competencies: true,
        requirements: true,
        benefits: true,
        category: {
          select: { name: true }
        },
        vendor: {
          select: { companyName: true }
        },
        instructors: {
          orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
          select: {
            id: true,
            role: true,
            isLead: true,
            roleNote: true,
            trainerProfile: {
              select: {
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
          orderBy: { sessionNumber: 'asc' },
          select: {
            id: true,
            sessionNumber: true,
            title: true,
            sessionDate: true,
            location: true,
            status: true,
            materials: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                type: true,
                title: true,
                startTime: true,
                endTime: true,
                durationMinutes: true,
                instructorName: true
              }
            },
            attendances: {
              where: {
                status: { in: ['PRESENT', 'LATE'] }
              },
              select: { id: true }
            }
          }
        },
        participants: {
          where: {
            attendanceStatus: { not: 'CANCELLED' }
          },
          select: { id: true }
        },
        assessments: {
          select: {
            finalScore: true,
            isPassed: true,
            status: true
          }
        },
        certificates: {
          where: {
            status: 'ISSUED'
          },
          select: { id: true }
        },
        ratings: {
          where: {
            trainerProfileId: trainerProfile.id,
            isVisible: true
          },
          select: {
            rating: true
          }
        }
      }
    })

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Kelas pelatihan tidak ditemukan.'
      }
    }

    const totalParticipants = training.participants.length
    const totalSessions = training.sessions.length
    const completedSessions = training.sessions.filter(s => s.status === 'COMPLETED').length
    const ongoingSessions = training.sessions.filter(s => s.status === 'ONGOING').length
    const scheduledSessions = training.sessions.filter(s => s.status === 'SCHEDULED').length

    const totalDurationMinutes = training.sessions.reduce(
      (sum, s) =>
        sum +
        s.materials
          .filter(m => m.type === 'TOPIC')
          .reduce((mSum, m) => mSum + (m.durationMinutes || 0), 0),
      0
    )

    const validScores = training.assessments
      .filter(a => a.finalScore !== null && a.finalScore !== undefined)
      .map(a => Number(a.finalScore))

    const averageScore =
      validScores.length > 0
        ? Number((validScores.reduce((acc, v) => acc + v, 0) / validScores.length).toFixed(1))
        : null

    const passedCount = training.assessments.filter(a => a.isPassed).length

    const averageRating =
      training.ratings.length > 0
        ? Number(
          (
            training.ratings.reduce((acc, r) => acc + r.rating, 0) / training.ratings.length
          ).toFixed(2)
        )
        : null

    // Pilih sesi sorotan: prioritas ONGOING -> SCHEDULED terdekat -> COMPLETED terakhir
    const ongoing = training.sessions.find(s => s.status === 'ONGOING')
    const nextScheduled = training.sessions.find(s => s.status === 'SCHEDULED')
    const lastCompleted = [...training.sessions].reverse().find(s => s.status === 'COMPLETED')
    const pickedSession = ongoing || nextScheduled || lastCompleted || null

    const data: TrainerTrainingOverviewData = {
      training: {
        id: training.id,
        publicId: training.publicId,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        shortDescription: training.shortDescription,
        description: training.description,
        status: training.status,
        level: training.level,
        method: training.method,
        categoryName: training.category?.name ?? null,
        vendorName: training.vendor?.companyName ?? null,
        isCollaborative: training.isCollaborative,
        startDate: training.startDate ? training.startDate.toISOString() : null,
        endDate: training.endDate ? training.endDate.toISOString() : null,
        registrationStart: training.registrationStart
          ? training.registrationStart.toISOString()
          : null,
        registrationEnd: training.registrationEnd ? training.registrationEnd.toISOString() : null,
        quota: training.quota,
        minParticipants: training.minParticipants,
        passingScore: training.passingScore,
        assessmentEnabled: training.assessmentEnabled,
        certificateEnabled: training.certificateEnabled,
        coverUrl: training.coverUrl,
        competencies: parseStringArray(training.competencies),
        requirements: parseStringArray(training.requirements),
        benefits: parseStringArray(training.benefits)
      },
      myAssignment: {
        role: assignment.role,
        isLead: assignment.isLead,
        roleNote: assignment.roleNote,
        assignedAt: assignment.assignedAt.toISOString()
      },
      instructors: training.instructors.map(inst => ({
        id: inst.id,
        fullName: inst.trainerProfile.user.fullName,
        avatarUrl: inst.trainerProfile.user.profile?.avatarUrl ?? null,
        role: inst.role,
        isLead: inst.isLead,
        roleNote: inst.roleNote,
        specialization: inst.trainerProfile.specialization
      })),
      metrics: {
        totalParticipants,
        quota: training.quota,
        totalSessions,
        completedSessions,
        ongoingSessions,
        scheduledSessions,
        totalDurationMinutes,
        assessedCount: validScores.length,
        passedCount,
        averageScore,
        issuedCertificatesCount: training.certificates.length,
        averageRating,
        totalRatings: training.ratings.length
      },
      highlightedSession: pickedSession
        ? {
          id: pickedSession.id,
          sessionNumber: pickedSession.sessionNumber,
          title: pickedSession.title,
          sessionDate: pickedSession.sessionDate.toISOString(),
          location: pickedSession.location,
          status: pickedSession.status,
          presentCount: pickedSession.attendances.length,
          totalParticipants,
          topics: pickedSession.materials
            .filter(m => m.type === 'TOPIC')
            .map(m => ({
              id: m.id,
              title: m.title,
              startTime: m.startTime,
              endTime: m.endTime,
              instructorName: m.instructorName
            }))
        }
        : null,
      recentSessions: training.sessions.map(s => ({
        id: s.id,
        sessionNumber: s.sessionNumber,
        title: s.title,
        sessionDate: s.sessionDate.toISOString(),
        location: s.location,
        status: s.status,
        materialsCount: s.materials.filter(m => m.type === 'TOPIC').length,
        presentCount: s.attendances.length
      }))
    }

    return {
      success: true as const,
      statusCode: 200,
      data
    }
  }
}
