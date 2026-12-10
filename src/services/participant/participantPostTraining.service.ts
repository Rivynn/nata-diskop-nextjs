import {
  ParticipantAttendanceStatus,
  PostTrainingEmploymentStatus,
  PostTrainingSessionStatus,
  RegistrationStatus,
  TrainingHistoryAction
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'

export type PostTrainingEmploymentStatusValue =
  | 'EMPLOYED'
  | 'SELF_EMPLOYED'
  | 'UNEMPLOYED'
  | 'STUDYING'

export type PostTrainingSessionStatusValue = 'DRAFT' | 'OPEN' | 'CLOSED'

export const POST_TRAINING_EMPLOYMENT_STATUSES: readonly PostTrainingEmploymentStatusValue[] = [
  'EMPLOYED',
  'SELF_EMPLOYED',
  'UNEMPLOYED',
  'STUDYING'
] as const

export const POST_TRAINING_EMPLOYMENT_LABELS: Record<
  PostTrainingEmploymentStatusValue,
  string
> = {
  EMPLOYED: 'Bekerja (Karyawan / Pegawai)',
  SELF_EMPLOYED: 'Berwirausaha / Usaha Mandiri',
  UNEMPLOYED: 'Belum Bekerja / Mencari Kerja',
  STUDYING: 'Melanjutkan Pendidikan / Pelatihan'
}

export function isPostTrainingEmploymentStatus(
  value: unknown
): value is PostTrainingEmploymentStatusValue {
  return (
    typeof value === 'string' &&
    (POST_TRAINING_EMPLOYMENT_STATUSES as readonly string[]).includes(value)
  )
}

export function isEmployedStatus(status: PostTrainingEmploymentStatusValue): boolean {
  return status === 'EMPLOYED' || status === 'SELF_EMPLOYED'
}

export type PostTrainingSessionItemDTO = {
  id: string
  publicId: string
  code: string
  title: string
  description: string | null
  status: PostTrainingSessionStatusValue
  openedAt: string | null
  closedAt: string | null
  response: {
    id: string
    employmentStatus: PostTrainingEmploymentStatusValue
    isEmployed: boolean
    companyName: string | null
    jobTitle: string | null
    workSector: string | null
    workLocation: string | null
    startedWorkingAt: string | null
    hasObstacle: boolean
    obstacleCategory: string | null
    obstacleDescription: string | null
    supportNeeded: string | null
    additionalNotes: string | null
    submittedAt: string
    updatedAt: string
  } | null
}

export type ParticipantPostTrainingPageDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    status: string
  }
  hasOpenSession: boolean
  activeSession: PostTrainingSessionItemDTO | null
  sessions: PostTrainingSessionItemDTO[]
}

export type SubmitPostTrainingInput = {
  sessionId: string
  employmentStatus: PostTrainingEmploymentStatusValue
  companyName?: string | null
  jobTitle?: string | null
  workSector?: string | null
  workLocation?: string | null
  startedWorkingAt?: string | null
  hasObstacle: boolean
  obstacleCategory?: string | null
  obstacleDescription?: string | null
  supportNeeded?: string | null
  additionalNotes?: string | null
}

export type ServiceResult<T> =
  | { success: true; statusCode: number; message?: string; data: T }
  | { success: false; statusCode: number; message: string }

function cleanText(value: string | null | undefined, maxLen?: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null

  return maxLen ? trimmed.slice(0, maxLen) : trimmed
}

export const ParticipantPostTrainingService = {
  async getForTraining(
    userId: string,
    trainingId: string
  ): Promise<ServiceResult<ParticipantPostTrainingPageDTO>> {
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
        postTrainingSessions: {
          orderBy: [{ openedAt: 'desc' }, { createdAt: 'desc' }]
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
          postTrainingResponses: {
            where: { trainingId: training.id }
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
        message: 'Kamu belum memiliki akses ke halaman survei pascapelatihan ini.'
      }
    }

    const responseMap = new Map(
      participant.postTrainingResponses.map(r => [r.sessionId, r])
    )

    const sessions: PostTrainingSessionItemDTO[] = training.postTrainingSessions.map(s => {
      const resp = responseMap.get(s.id) ?? null

      return {
        id: s.id,
        publicId: s.publicId,
        code: s.code,
        title: s.title,
        description: s.description,
        status: s.status as PostTrainingSessionStatusValue,
        openedAt: s.openedAt ? s.openedAt.toISOString() : null,
        closedAt: s.closedAt ? s.closedAt.toISOString() : null,
        response: resp
          ? {
            id: resp.id,
            employmentStatus: resp.employmentStatus as PostTrainingEmploymentStatusValue,
            isEmployed: resp.isEmployed,
            companyName: resp.companyName,
            jobTitle: resp.jobTitle,
            workSector: resp.workSector,
            workLocation: resp.workLocation,
            startedWorkingAt: resp.startedWorkingAt
              ? resp.startedWorkingAt.toISOString()
              : null,
            hasObstacle: resp.hasObstacle,
            obstacleCategory: resp.obstacleCategory,
            obstacleDescription: resp.obstacleDescription,
            supportNeeded: resp.supportNeeded,
            additionalNotes: resp.additionalNotes,
            submittedAt: resp.submittedAt.toISOString(),
            updatedAt: resp.updatedAt.toISOString()
          }
          : null
      }
    })

    const activeSession =
      sessions.find(s => s.status === PostTrainingSessionStatus.OPEN) ?? null

    return {
      success: true,
      statusCode: 200,
      data: {
        training: {
          id: training.id,
          code: training.code,
          title: training.title,
          batchLabel: training.batchLabel,
          status: training.status
        },
        hasOpenSession: Boolean(activeSession),
        activeSession,
        sessions
      }
    }
  },

  async submitResponse(
    userId: string,
    trainingId: string,
    input: SubmitPostTrainingInput
  ): Promise<ServiceResult<{ id: string }>> {
    const cleanUserId = typeof userId === 'string' ? userId.trim() : ''
    const cleanTrainingId = typeof trainingId === 'string' ? trainingId.trim() : ''
    const cleanSessionId = typeof input.sessionId === 'string' ? input.sessionId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    if (!cleanTrainingId || !cleanSessionId) {
      return {
        success: false,
        statusCode: 400,
        message: 'Data pelatihan atau sesi pascapelatihan tidak lengkap.'
      }
    }

    if (!isPostTrainingEmploymentStatus(input.employmentStatus)) {
      return {
        success: false,
        statusCode: 400,
        message: 'Status pekerjaan/usaha tidak valid.'
      }
    }

    const session = await prisma.postTrainingSession.findFirst({
      where: {
        id: cleanSessionId,
        trainingId: cleanTrainingId,
        training: { deletedAt: null }
      }
    })

    if (!session) {
      return {
        success: false,
        statusCode: 404,
        message: 'Sesi pascapelatihan tidak ditemukan.'
      }
    }

    if (session.status !== PostTrainingSessionStatus.OPEN) {
      return {
        success: false,
        statusCode: 400,
        message: 'Sesi pascapelatihan belum dibuka atau sudah ditutup oleh pegawai/admin.'
      }
    }

    const [participant, registration, actorUser] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: {
          trainingId_userId: {
            trainingId: cleanTrainingId,
            userId: cleanUserId
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: {
          trainingId_userId: {
            trainingId: cleanTrainingId,
            userId: cleanUserId
          }
        }
      }),
      prisma.user.findUnique({
        where: { id: cleanUserId },
        select: { fullName: true, username: true, email: true }
      })
    ])

    const isRejectedOrCancelled =
      registration?.registrationStatus === RegistrationStatus.REJECTED ||
      registration?.registrationStatus === RegistrationStatus.CANCELLED ||
      participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

    if (!participant || isRejectedOrCancelled) {
      return {
        success: false,
        statusCode: 403,
        message: 'Kamu tidak terdaftar aktif pada pelatihan ini.'
      }
    }

    const employmentEnum = input.employmentStatus as PostTrainingEmploymentStatus
    const isEmployed = isEmployedStatus(input.employmentStatus)

    let startedWorkingDate: Date | null = null
    if (input.startedWorkingAt && input.startedWorkingAt.trim()) {
      const parsed = new Date(input.startedWorkingAt.trim())
      if (!Number.isNaN(parsed.getTime())) {
        startedWorkingDate = parsed
      }
    }

    const hasObstacle = Boolean(input.hasObstacle)
    const actorName = actorUser?.fullName || actorUser?.username || actorUser?.email || cleanUserId

    const saved = await prisma.$transaction(async tx => {
      const record = await tx.postTrainingResponse.upsert({
        where: {
          sessionId_participantId: {
            sessionId: session.id,
            participantId: participant.id
          }
        },
        create: {
          sessionId: session.id,
          trainingId: cleanTrainingId,
          participantId: participant.id,
          employmentStatus: employmentEnum,
          isEmployed,
          companyName: cleanText(input.companyName, 180),
          jobTitle: cleanText(input.jobTitle, 150),
          workSector: cleanText(input.workSector, 120),
          workLocation: cleanText(input.workLocation, 150),
          startedWorkingAt: startedWorkingDate,
          hasObstacle,
          obstacleCategory: hasObstacle ? cleanText(input.obstacleCategory, 120) : null,
          obstacleDescription: hasObstacle ? cleanText(input.obstacleDescription) : null,
          supportNeeded: cleanText(input.supportNeeded),
          additionalNotes: cleanText(input.additionalNotes)
        },
        update: {
          employmentStatus: employmentEnum,
          isEmployed,
          companyName: cleanText(input.companyName, 180),
          jobTitle: cleanText(input.jobTitle, 150),
          workSector: cleanText(input.workSector, 120),
          workLocation: cleanText(input.workLocation, 150),
          startedWorkingAt: startedWorkingDate,
          hasObstacle,
          obstacleCategory: hasObstacle ? cleanText(input.obstacleCategory, 120) : null,
          obstacleDescription: hasObstacle ? cleanText(input.obstacleDescription) : null,
          supportNeeded: cleanText(input.supportNeeded),
          additionalNotes: cleanText(input.additionalNotes)
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: cleanTrainingId,
          action: TrainingHistoryAction.POST_TRAINING_SUBMITTED,
          description: `Peserta ${actorName} mengisi survei pascapelatihan (${session.title}).`,
          changedById: cleanUserId,
          changedByName: actorName,
          newValue: {
            sessionId: session.id,
            employmentStatus: input.employmentStatus,
            isEmployed,
            hasObstacle
          }
        }
      })

      return record
    })

    return {
      success: true,
      statusCode: 200,
      message: 'Data pascapelatihan berhasil disimpan.',
      data: { id: saved.id }
    }
  }
}
