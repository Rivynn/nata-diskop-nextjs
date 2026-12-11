import {
  ParticipantAttendanceStatus,
  PostTrainingSessionStatus,
  RegistrationStatus,
  TrainingHistoryAction
} from '@/generated/prisma/client'
import type { PostTrainingEmploymentStatus } from '@/generated/prisma/client'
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
  sessionId?: string
  employmentStatus: PostTrainingEmploymentStatusValue | 'ENTREPRENEUR'
  companyName?: string | null
  jobTitle?: string | null
  workSector?: string | null
  workLocation?: string | null
  startedWorkingAt?: string | null
  hasObstacle?: boolean
  obstacleCategory?: string | null
  obstacleDescription?: string | null
  supportNeeded?: string | null
  additionalNotes?: string | null
  businessProgressNote?: string | null
  satisfactionScore?: number | null
}

export type ParticipantSurveyHistoryItemDTO = {
  id: string
  sessionId: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  batchLabel: string | null
  surveyTitle: string
  description: string | null
  sessionStatus: PostTrainingSessionStatusValue
  status: 'SUBMITTED' | 'PENDING'
  submittedAt: string | null
  dueDate: string | null
  employmentStatus: PostTrainingEmploymentStatusValue | null
  businessProgressNote: string | null
  satisfactionScore: number | null
  companyName: string | null
  jobTitle: string | null
  workSector: string | null
  workLocation: string | null
  hasObstacle: boolean
  obstacleDescription: string | null
  supportNeeded: string | null
  additionalNotes: string | null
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

function normalizeEmploymentStatus(value: unknown): PostTrainingEmploymentStatusValue | null {
  if (typeof value !== 'string') return null
  const upper = value.trim().toUpperCase()
  if (upper === 'ENTREPRENEUR') return 'SELF_EMPLOYED'
  if (isPostTrainingEmploymentStatus(upper)) return upper
  return null
}

const SATISFACTION_TAG_REGEX = /\[Skor Kepuasan:\s*(\d(?:\.\d+)?)\/5\]\s*/i

function composeNotesWithSatisfaction(
  additionalNotes?: string | null,
  businessProgressNote?: string | null,
  satisfactionScore?: number | null
): string | null {
  const baseText = cleanText(businessProgressNote) || cleanText(additionalNotes)
  const score =
    typeof satisfactionScore === 'number' &&
    Number.isFinite(satisfactionScore) &&
    satisfactionScore >= 1 &&
    satisfactionScore <= 5
      ? Math.round(satisfactionScore)
      : null

  if (!score) return baseText
  const cleanedBase = baseText ? baseText.replace(SATISFACTION_TAG_REGEX, '').trim() : ''
  return cleanedBase ? `[Skor Kepuasan: ${score}/5] ${cleanedBase}` : `[Skor Kepuasan: ${score}/5]`
}

function extractSatisfactionAndNote(rawNotes?: string | null): {
  satisfactionScore: number | null
  note: string | null
} {
  if (!rawNotes) return { satisfactionScore: null, note: null }
  const match = rawNotes.match(SATISFACTION_TAG_REGEX)
  const score = match ? Number(match[1]) : null
  const cleaned = rawNotes.replace(SATISFACTION_TAG_REGEX, '').trim()

  return {
    satisfactionScore: score && Number.isFinite(score) ? score : null,
    note: cleaned || null
  }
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
    const rawSessionId = typeof input.sessionId === 'string' ? input.sessionId.trim() : ''

    if (!cleanUserId) {
      return { success: false, statusCode: 401, message: 'Sesi tidak valid.' }
    }

    if (!cleanTrainingId) {
      return {
        success: false,
        statusCode: 400,
        message: 'ID pelatihan wajib diisi.'
      }
    }

    const resolvedEmploymentStatus = normalizeEmploymentStatus(input.employmentStatus)
    if (!resolvedEmploymentStatus) {
      return {
        success: false,
        statusCode: 400,
        message: 'Status pekerjaan/usaha tidak valid.'
      }
    }

    const session = rawSessionId
      ? await prisma.postTrainingSession.findFirst({
          where: {
            id: rawSessionId,
            trainingId: cleanTrainingId,
            training: { deletedAt: null }
          }
        })
      : await prisma.postTrainingSession.findFirst({
          where: {
            trainingId: cleanTrainingId,
            status: PostTrainingSessionStatus.OPEN,
            training: { deletedAt: null }
          },
          orderBy: [{ openedAt: 'desc' }, { createdAt: 'desc' }]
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

    const employmentEnum = resolvedEmploymentStatus as PostTrainingEmploymentStatus
    const isEmployed = isEmployedStatus(resolvedEmploymentStatus)

    let startedWorkingDate: Date | null = null
    if (input.startedWorkingAt && input.startedWorkingAt.trim()) {
      const parsed = new Date(input.startedWorkingAt.trim())
      if (!Number.isNaN(parsed.getTime())) {
        startedWorkingDate = parsed
      }
    }

    const hasObstacle = Boolean(input.hasObstacle)
    const composedNotes = composeNotesWithSatisfaction(
      input.additionalNotes,
      input.businessProgressNote,
      input.satisfactionScore
    )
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
          additionalNotes: composedNotes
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
          additionalNotes: composedNotes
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
            employmentStatus: resolvedEmploymentStatus,
            isEmployed,
            hasObstacle,
            ...(typeof input.satisfactionScore === 'number'
              ? { satisfactionScore: input.satisfactionScore }
              : {})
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
  },

  async listGlobalHistory(userId: string): Promise<ParticipantSurveyHistoryItemDTO[]> {
    const participations = await prisma.trainingParticipant.findMany({
      where: {
        userId,
        attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED },
        training: { deletedAt: null }
      },
      select: {
        id: true,
        training: {
          select: {
            id: true,
            code: true,
            title: true,
            batchLabel: true,
            postTrainingSessions: {
              orderBy: [{ openedAt: 'desc' }, { createdAt: 'desc' }],
              select: {
                id: true,
                title: true,
                description: true,
                status: true,
                openedAt: true,
                closedAt: true,
                createdAt: true
              }
            }
          }
        },
        postTrainingResponses: {
          select: {
            id: true,
            sessionId: true,
            employmentStatus: true,
            companyName: true,
            jobTitle: true,
            workSector: true,
            workLocation: true,
            hasObstacle: true,
            obstacleDescription: true,
            supportNeeded: true,
            additionalNotes: true,
            submittedAt: true
          }
        }
      }
    })

    const items: ParticipantSurveyHistoryItemDTO[] = []

    for (const part of participations) {
      const responseBySessionId = new Map(
        part.postTrainingResponses.map(r => [r.sessionId, r])
      )

      for (const session of part.training.postTrainingSessions) {
        const resp = responseBySessionId.get(session.id) ?? null
        if (session.status === PostTrainingSessionStatus.DRAFT && !resp) {
          continue
        }

        const extracted = extractSatisfactionAndNote(resp?.additionalNotes)

        items.push({
          id: resp?.id || `pending-${session.id}`,
          sessionId: session.id,
          trainingId: part.training.id,
          trainingCode: part.training.code,
          trainingTitle: part.training.title,
          batchLabel: part.training.batchLabel,
          surveyTitle: session.title,
          description: session.description,
          sessionStatus: session.status as PostTrainingSessionStatusValue,
          status: resp ? 'SUBMITTED' : 'PENDING',
          submittedAt: resp ? resp.submittedAt.toISOString() : null,
          dueDate: session.closedAt ? session.closedAt.toISOString() : null,
          employmentStatus: (resp?.employmentStatus as PostTrainingEmploymentStatusValue) ?? null,
          businessProgressNote: extracted.note,
          satisfactionScore: extracted.satisfactionScore,
          companyName: resp?.companyName ?? null,
          jobTitle: resp?.jobTitle ?? null,
          workSector: resp?.workSector ?? null,
          workLocation: resp?.workLocation ?? null,
          hasObstacle: Boolean(resp?.hasObstacle),
          obstacleDescription: resp?.obstacleDescription ?? null,
          supportNeeded: resp?.supportNeeded ?? null,
          additionalNotes: resp?.additionalNotes ?? null
        })
      }
    }

    items.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'PENDING' ? -1 : 1
      }
      const aTime = new Date(a.submittedAt || a.dueDate || 0).getTime()
      const bTime = new Date(b.submittedAt || b.dueDate || 0).getTime()
      return bTime - aTime
    })

    return items
  }
}
