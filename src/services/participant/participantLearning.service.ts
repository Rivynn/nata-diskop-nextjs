import {
  ParticipantAttendanceStatus,
  RegistrationStatus,
  SessionAttendanceStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type LearningMaterialDTO = {
  id: string
  order: number
  type: 'TOPIC' | 'BREAK' | string
  title: string
  description: string | null
  instructorName: string | null
  instructorId: string | null
  startTime: string
  endTime: string
  durationMinutes: number
}

export type LearningSessionDTO = {
  id: string
  sessionNumber: number
  title: string
  description: string | null
  sessionDate: string
  location: string | null
  status: string
  attendanceOpenedAt: string | null
  attendanceClosedAt: string | null
  attendanceDurationMin: number | null
  hasAttendanceCode: boolean
  userAttendance: {
    status: SessionAttendanceStatus | string
    method: string | null
    checkInAt: string | null
    notes: string | null
  } | null
  materials: LearningMaterialDTO[]
}

export type LearningInstructorDTO = {
  id: string
  fullName: string
  role: string
  isLead: boolean
  roleNote: string | null
  specialization: string | null
  position: string | null
  institution: string | null
  avatarUrl: string | null
}

export type ParticipantLearningWorkspaceDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    categoryName: string | null
    method: string
    level: string
    status: string
    startDate: string | null
    endDate: string | null
    passingScore: number
    chatRoomId: string | null
  }
  participant: {
    participantId: string
    attendanceStatus: ParticipantAttendanceStatus
    registrationStatus: RegistrationStatus | null
    totalSessions: number
    attendedSessions: number
    progressPercent: number
  }
  sessions: LearningSessionDTO[]
  instructors: LearningInstructorDTO[]
}

export const ParticipantLearningService = {
  async getWorkspaceForUser(userId: string, trainingId: string) {
    const cleanId = trainingId.trim()
    if (!cleanId) {
      return {
        success: false as const,
        statusCode: 400,
        message: 'ID pelatihan tidak valid.',
        data: undefined
      }
    }

    const training = await prisma.training.findFirst({
      where: {
        id: cleanId,
        deletedAt: null
      },
      include: {
        category: { select: { name: true } },
        chatRoom: { select: { id: true } },
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          include: {
            materials: {
              orderBy: { order: 'asc' }
            }
          }
        },
        instructors: {
          orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
          include: {
            trainerProfile: {
              include: {
                user: {
                  select: {
                    fullName: true,
                    deletedAt: true,
                    profile: { select: { avatarUrl: true } }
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
        },
        include: {
          sessionAttendances: true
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

    const hasApprovedAccess =
      Boolean(participant) &&
      !isRejectedOrCancelled &&
      (!registration || registration.registrationStatus === RegistrationStatus.APPROVED)

    if (!participant || !hasApprovedAccess) {
      return {
        success: false as const,
        statusCode: 403,
        message:
          registration?.registrationStatus === RegistrationStatus.PENDING
            ? 'Pendaftaran kamu masih menunggu verifikasi admin sebelum masuk ruang belajar.'
            : 'Kamu belum memiliki akses ke ruang belajar pelatihan ini.',
        data: undefined
      }
    }

    const attendanceMap = new Map(
      participant.sessionAttendances.map(att => [att.sessionId, att])
    )

    const totalSessions = training.sessions.length
    const attendedSessions = training.sessions.filter(s => {
      const att = attendanceMap.get(s.id)
      return (
        att?.status === SessionAttendanceStatus.PRESENT ||
        att?.status === SessionAttendanceStatus.LATE
      )
    }).length

    const progressPercent =
      totalSessions > 0 ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100)) : 0

    const sessions: LearningSessionDTO[] = training.sessions.map(s => {
      const att = attendanceMap.get(s.id)

      return {
        id: s.id,
        sessionNumber: s.sessionNumber,
        title: s.title,
        description: s.description,
        sessionDate: s.sessionDate.toISOString(),
        location: s.location,
        status: s.status,
        attendanceOpenedAt: s.attendanceOpenedAt ? s.attendanceOpenedAt.toISOString() : null,
        attendanceClosedAt: s.attendanceClosedAt ? s.attendanceClosedAt.toISOString() : null,
        attendanceDurationMin: s.attendanceDurationMin,
        hasAttendanceCode: Boolean(s.attendanceCode),
        userAttendance: att
          ? {
            status: att.status,
            method: att.method,
            checkInAt: att.checkInAt ? att.checkInAt.toISOString() : null,
            notes: att.notes
          }
          : null,
        materials: s.materials.map(m => ({
          id: m.id,
          order: m.order,
          type: m.type,
          title: m.title,
          description: m.description,
          instructorName: m.instructorName,
          instructorId: m.instructorId,
          startTime: m.startTime,
          endTime: m.endTime,
          durationMinutes: m.durationMinutes
        }))
      }
    })

    const instructors: LearningInstructorDTO[] = training.instructors
      .filter(rel => !rel.trainerProfile.user.deletedAt)
      .map(rel => ({
        id: rel.trainerProfile.id,
        fullName: rel.trainerProfile.user.fullName,
        role: rel.role,
        isLead: rel.isLead,
        roleNote: rel.roleNote,
        specialization: rel.trainerProfile.specialization,
        position: rel.trainerProfile.position,
        institution: rel.trainerProfile.institution,
        avatarUrl: rel.trainerProfile.user.profile?.avatarUrl ?? null
      }))

    const data: ParticipantLearningWorkspaceDTO = {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        categoryName: training.category?.name ?? null,
        method: training.method,
        level: training.level,
        status: training.status,
        startDate: training.startDate ? training.startDate.toISOString() : null,
        endDate: training.endDate ? training.endDate.toISOString() : null,
        passingScore: training.passingScore,
        chatRoomId: training.chatRoom?.id ?? null
      },
      participant: {
        participantId: participant.id,
        attendanceStatus: participant.attendanceStatus,
        registrationStatus: registration?.registrationStatus ?? null,
        totalSessions,
        attendedSessions,
        progressPercent
      },
      sessions,
      instructors
    }

    return {
      success: true as const,
      statusCode: 200,
      message: 'Workspace pembelajaran berhasil dimuat.',
      data
    }
  }
}
