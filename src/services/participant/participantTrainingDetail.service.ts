import type {
  TrainingStatus
} from '@/generated/prisma/client';
import {
  ParticipantAttendanceStatus,
  RegistrationStatus
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type ParticipantTrainingInstructorDTO = {
  id: string
  fullName: string
  role: 'HEAD' | 'INSTRUCTOR' | string
  isLead: boolean
  roleNote: string | null
  specialization: string | null
  position: string | null
  institution: string | null
  avatarUrl: string | null
}

export type ParticipantTrainingSessionSummaryDTO = {
  id: string
  sessionNumber: number
  title: string
  sessionDate: string
  location: string | null
  status: string
  attendanceStatus: string | null
}

export type ParticipantTrainingDetailDTO = {
  id: string
  code: string
  slug: string
  title: string
  batchLabel: string | null
  shortDescription: string
  description: string | null
  categoryName: string | null
  vendorName: string | null
  isCollaborative: boolean
  level: string
  method: string
  status: TrainingStatus
  startDate: string | null
  endDate: string | null
  quota: number
  participantCount: number
  passingScore: number
  assessmentEnabled: boolean
  certificateEnabled: boolean
  certificateNote: string | null
  coverUrl: string | null
  targetAudience: string | null
  competencies: string[]
  benefits: string[]
  requirements: string[]
  curriculum: {
    title: string
    description?: string
    durationHours?: number
  }[]
  enrollment: {
    isParticipant: boolean
    participantId: string | null
    attendanceStatus: ParticipantAttendanceStatus | null
    joinedAt: string | null
    registrationId: string | null
    registrationCode: string | null
    registrationStatus: RegistrationStatus | null
    registeredAt: string | null
    rejectionReason: string | null
    canAccessWorkspace: boolean
  }
  progress: {
    totalSessions: number
    attendedSessions: number
    progressPercent: number
    finalScore: number | null
    gradeLabel: string | null
    isPassed: boolean
    certificateStatus: string | null
    certificateNumber: string | null
  }
  instructors: ParticipantTrainingInstructorDTO[]
  sessions: ParticipantTrainingSessionSummaryDTO[]
  chatRoomId: string | null
}

function toStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.map(item => String(item ?? '').trim()).filter(Boolean)
}

function toCurriculumArray(raw: unknown) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(item => item && typeof item === 'object')
    .map((item: any) => ({
      title: String(item.title || 'Modul Pelatihan'),
      description: item.description ? String(item.description) : undefined,
      durationHours: typeof item.durationHours === 'number' ? item.durationHours : undefined
    }))
}

export const ParticipantTrainingDetailService = {
  async getDetailForUser(userId: string, trainingId: string) {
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
        vendor: { select: { companyName: true } },
        chatRoom: { select: { id: true } },
        _count: {
          select: { participants: true }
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
        },
        sessions: {
          orderBy: { sessionNumber: 'asc' },
          select: {
            id: true,
            sessionNumber: true,
            title: true,
            sessionDate: true,
            location: true,
            status: true
          }
        }
      }
    })

    if (!training) {
      return {
        success: false as const,
        statusCode: 404,
        message: 'Data pelatihan tidak ditemukan.',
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
            take: 1,
            orderBy: { updatedAt: 'desc' }
          },
          certificates: {
            take: 1,
            orderBy: { issuedAt: 'desc' }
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

    const attendanceBySession = new Map<string, string>()
    if (participant) {
      for (const att of participant.sessionAttendances) {
        attendanceBySession.set(att.sessionId, att.status)
      }
    }

    const totalSessions = training.sessions.length
    const attendedSessions = participant
      ? participant.sessionAttendances.filter(
        a => a.status === 'PRESENT' || a.status === 'LATE'
      ).length
      : 0

    const progressPercent =
      totalSessions > 0 ? Math.min(100, Math.round((attendedSessions / totalSessions) * 100)) : 0

    const latestAssessment = participant?.assessments?.[0] ?? null
    const latestCertificate = participant?.certificates?.[0] ?? null

    // Peserta boleh masuk ruang belajar jika terdaftar aktif dan pendaftaran tidak ditolak/dibatalkan/pending
    const isRejectedOrCancelled =
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED ||
      participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

    const isApprovedOrActiveParticipant =
      Boolean(participant) &&
      (!registration || registration.registrationStatus === RegistrationStatus.APPROVED)

    const canAccessWorkspace = Boolean(isApprovedOrActiveParticipant && !isRejectedOrCancelled)

    const data: ParticipantTrainingDetailDTO = {
      id: training.id,
      code: training.code,
      slug: training.slug,
      title: training.title,
      batchLabel: training.batchLabel,
      shortDescription: training.shortDescription,
      description: training.description,
      categoryName: training.category?.name ?? null,
      vendorName: training.vendor?.companyName ?? null,
      isCollaborative: training.isCollaborative,
      level: training.level,
      method: training.method,
      status: training.status,
      startDate: training.startDate ? training.startDate.toISOString() : null,
      endDate: training.endDate ? training.endDate.toISOString() : null,
      quota: training.quota,
      participantCount: training._count.participants,
      passingScore: training.passingScore,
      assessmentEnabled: training.assessmentEnabled,
      certificateEnabled: training.certificateEnabled,
      certificateNote: training.certificateNote,
      coverUrl: training.coverUrl,
      targetAudience: training.targetAudience,
      competencies: toStringArray(training.competencies),
      benefits: toStringArray(training.benefits),
      requirements: toStringArray(training.requirements),
      curriculum: toCurriculumArray(training.curriculum),
      enrollment: {
        isParticipant: Boolean(participant),
        participantId: participant?.id ?? null,
        attendanceStatus: participant?.attendanceStatus ?? null,
        joinedAt: participant?.joinedAt ? participant.joinedAt.toISOString() : null,
        registrationId: registration?.id ?? null,
        registrationCode: registration?.registrationCode ?? null,
        registrationStatus: registration?.registrationStatus ?? null,
        registeredAt: registration?.registeredAt ? registration.registeredAt.toISOString() : null,
        rejectionReason: registration?.rejectionReason ?? null,
        canAccessWorkspace
      },
      progress: {
        totalSessions,
        attendedSessions,
        progressPercent,
        finalScore: latestAssessment?.finalScore ? Number(latestAssessment.finalScore) : null,
        gradeLabel: latestAssessment?.gradeLabel ?? null,
        isPassed: Boolean(latestAssessment?.isPassed),
        certificateStatus: latestCertificate?.status ?? null,
        certificateNumber: latestCertificate?.certificateNumber ?? null
      },
      instructors: training.instructors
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
        })),
      sessions: training.sessions.map(s => ({
        id: s.id,
        sessionNumber: s.sessionNumber,
        title: s.title,
        sessionDate: s.sessionDate.toISOString(),
        location: s.location,
        status: s.status,
        attendanceStatus: attendanceBySession.get(s.id) ?? null
      })),
      chatRoomId: training.chatRoom?.id ?? null
    }

    return {
      success: true as const,
      statusCode: 200,
      message: 'Detail informasi pelatihan berhasil dimuat.',
      data
    }
  }
}
