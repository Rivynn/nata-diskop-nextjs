import {
  AssessmentStatus,
  AssignmentCategory,
  AssignmentCommentScope,
  AssignmentSubmissionStatus,
  ParticipantAttendanceStatus,
  RegistrationStatus,
  TrainingHistoryAction
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { NotificationService } from '@/services/notification.service'

export class AssignmentServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
    this.name = 'AssignmentServiceError'
  }
}

export type AssignmentActorRole = 'ADMIN' | 'TRAINER' | 'STAFF'

export type TrainingAssignmentDTO = {
  id: string
  trainingId: string
  sessionId: string | null
  sessionTitle: string | null
  title: string
  description: string | null
  category: AssignmentCategory
  weightPercent: number
  maxScore: number
  dueDate: string | null
  attachmentUrl: string | null
  attachmentName: string | null
  attachmentMime: string | null
  attachmentSize: number | null
  isPublished: boolean
  allowResubmit: boolean
  createdByName: string | null
  createdAt: string
  updatedAt: string
  submittedCount: number
  gradedCount: number
  revisionCount: number
  classCommentsCount: number
  totalParticipants: number
}

export type AssignmentCommentDTO = {
  id: string
  assignmentId: string
  participantId: string | null
  scope: AssignmentCommentScope
  content: string
  isReturnNote: boolean
  createdAt: string
  author: {
    id: string
    fullName: string
    avatarUrl: string | null
    roleLabel: 'Pelatih' | 'Admin' | 'Pegawai' | 'Peserta'
  }
}

export type AssignmentSubmissionRowDTO = {
  submissionId: string | null
  assignmentId: string
  participantId: string
  userId: string
  fullName: string
  participantCode: string | null
  avatarUrl: string | null
  institution: string | null
  status: AssignmentSubmissionStatus
  notes: string | null
  fileUrl: string | null
  fileName: string | null
  fileMime: string | null
  fileSize: number | null
  score: number | null
  feedback: string | null
  submittedAt: string | null
  gradedAt: string | null
  gradedByName: string | null
  privateCommentsCount: number
}

export type ParticipantGlobalScoreMatrixRow = {
  participantId: string
  userId: string
  fullName: string
  email: string | null
  participantCode: string | null
  avatarUrl: string | null
  institution: string | null
  submissionsByAssignment: Record<
    string,
    {
      submissionId: string | null
      status: AssignmentSubmissionStatus
      score: number | null
      weightedContribution: number
      fileUrl: string | null
      fileName: string | null
      fileMime: string | null
      submittedAt: string | null
      feedback: string | null
    }
  >
  autoTaskScore: number | null
  manualTaskScore: number | null
  effectiveTaskScore: number | null
  examScore: number | null
  practiceScore: number | null
  computedFinalScore: number | null
  manualFinalScore: number | null
  finalScore: number | null
  finalScoreSource: 'AUTO' | 'MANUAL'
  manualOverrideReason: string | null
  gradeLabel: string | null
  isPassed: boolean
  feedback: string | null
  gradedByName: string | null
  gradedAt: string | null
}

export type TrainingAssignmentsWorkspaceDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    passingScore: number
  }
  permissions: {
    actorRole: AssignmentActorRole
    canManage: boolean
    isReadOnly: boolean
  }
  sessions: Array<{
    id: string
    sessionNumber: number
    title: string
  }>
  weightSummary: {
    publishedCount: number
    draftCount: number
    totalPublishedWeight: number
    isBalanced100: boolean
    remainingWeight: number
  }
  assignments: TrainingAssignmentDTO[]
  submissions: AssignmentSubmissionRowDTO[]
  participantsMatrix: ParticipantGlobalScoreMatrixRow[]
}

export type ParticipantAssignmentItemDTO = {
  id: string
  sessionTitle: string | null
  title: string
  description: string | null
  category: AssignmentCategory
  weightPercent: number
  maxScore: number
  dueDate: string | null
  attachmentUrl: string | null
  attachmentName: string | null
  attachmentMime: string | null
  attachmentSize: number | null
  allowResubmit: boolean
  classCommentCount: number
  privateCommentCount: number
  submission: {
    id: string
    status: AssignmentSubmissionStatus
    notes: string | null
    fileUrl: string | null
    fileName: string | null
    fileMime: string | null
    fileSize: number | null
    score: number | null
    weightedContribution: number
    feedback: string | null
    submittedAt: string
    gradedAt: string | null
    gradedByName: string | null
  } | null
}

export type ParticipantTasksPageDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    passingScore: number
  }
  participant: {
    participantId: string
  }
  weightSummary: {
    publishedCount: number
    totalPublishedWeight: number
  }
  scoreSummary: {
    autoTaskScore: number | null
    manualTaskScore: number | null
    effectiveTaskScore: number | null
    examScore: number | null
    practiceScore: number | null
    computedFinalScore: number | null
    manualFinalScore: number | null
    finalScore: number | null
    finalScoreSource: 'AUTO' | 'MANUAL'
    manualOverrideReason: string | null
    gradeLabel: string | null
    isPassed: boolean
    feedback: string | null
  }
  assignments: ParticipantAssignmentItemDTO[]
}

export type ParticipantAssignmentDetailDTO = {
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    passingScore: number
  }
  participant: {
    participantId: string
  }
  scoreSummary: ParticipantTasksPageDTO['scoreSummary']
  assignment: ParticipantAssignmentItemDTO & {
    createdAt: string
    createdByName: string | null
  }
  classComments: AssignmentCommentDTO[]
  privateComments: AssignmentCommentDTO[]
}

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

function toNum(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function clampScore(value: number, max = 100) {
  return Number(Math.min(max, Math.max(0, value)).toFixed(2))
}

function computeGradeLabel(score: number | null, passingScore: number) {
  if (score === null) return { isPassed: false, gradeLabel: null }
  const isPassed = score >= passingScore
  const gradeLabel =
    score >= 90
      ? 'A'
      : score >= 85
        ? 'B+'
        : score >= 80
          ? 'B'
          : score >= 75
            ? 'C+'
            : score >= 70
              ? 'C'
              : score >= 60
                ? 'D'
                : 'E'
  return { isPassed, gradeLabel }
}

function computeWeightedTaskBreakdown(
  publishedAssignments: Array<{ id: string; weightPercent: unknown; maxScore: number }>,
  submissionByAssignmentId: Map<string, { score: unknown }>
) {
  if (publishedAssignments.length === 0) {
    return {
      autoTaskScore: null as number | null,
      totalWeight: 0,
      contributions: new Map<string, number>()
    }
  }

  const weights = publishedAssignments.map(a => Math.max(0, Number(a.weightPercent) || 0))
  const totalWeight = weights.reduce((sum, w) => sum + w, 0)
  const contributions = new Map<string, number>()

  let anyGraded = false
  let weightedSum = 0

  publishedAssignments.forEach((assignment, idx) => {
    const sub = submissionByAssignmentId.get(assignment.id)
    const rawScore = toNum(sub?.score)
    if (rawScore !== null) anyGraded = true

    const normalizedPercent =
      totalWeight > 0 ? (weights[idx] / totalWeight) * 100 : 100 / publishedAssignments.length

    const normalizedScore100 =
      rawScore !== null
        ? assignment.maxScore > 0 && assignment.maxScore !== 100
          ? (rawScore / assignment.maxScore) * 100
          : rawScore
        : 0

    const contrib = Number(((normalizedScore100 * normalizedPercent) / 100).toFixed(2))
    contributions.set(assignment.id, rawScore !== null ? contrib : 0)
    weightedSum += (normalizedScore100 * normalizedPercent) / 100
  })

  return {
    autoTaskScore: anyGraded ? Number(Math.min(100, Math.max(0, weightedSum)).toFixed(2)) : null,
    totalWeight: Number(totalWeight.toFixed(2)),
    contributions
  }
}

function computeAutoGlobalFinalScore(input: {
  effectiveTaskScore: number | null
  examScore: number | null
  practiceScore: number | null
}): number | null {
  const { effectiveTaskScore, examScore, practiceScore } = input
  if (effectiveTaskScore === null && examScore === null && practiceScore === null) {
    return null
  }
  if (examScore === null && practiceScore === null) {
    return effectiveTaskScore
  }
  const weighted =
    (effectiveTaskScore ?? 0) * 0.3 + (examScore ?? 0) * 0.3 + (practiceScore ?? 0) * 0.4
  return Number(Math.min(100, Math.max(0, weighted)).toFixed(2))
}

const ASSIGNMENT_CATEGORY_LABELS: Record<AssignmentCategory, string> = {
  SMALL_TASK: 'Tugas Kecil',
  QUIZ: 'Kuis / Latihan',
  PRACTICE: 'Praktik',
  FINAL_PROJECT: 'Projek Akhir'
}

function resolveAuthorRoleLabel(input: {
  isPrimaryAdmin?: boolean
  roles: Array<{ role: { name: string } }>
  trainerUserIds: Set<string>
  authorId: string
}): 'Pelatih' | 'Admin' | 'Pegawai' | 'Peserta' {
  const names = new Set(input.roles.map(r => r.role.name.toUpperCase()))

  if (input.isPrimaryAdmin || names.has('ADMIN') || names.has('SUPER_ADMIN') || names.has('SUPERADMIN')) {
    return 'Admin'
  }
  if (input.trainerUserIds.has(input.authorId) || names.has('TRAINER') || names.has('PELATIH') || names.has('INSTRUCTOR')) {
    return 'Pelatih'
  }
  if (names.has('STAFF') || names.has('PEGAWAI') || names.has('EMPLOYEE')) {
    return 'Pegawai'
  }
  return 'Peserta'
}

async function resolveTrainingRecipientUserIds(trainingId: string, excludeUserId?: string): Promise<string[]> {
  const [participants, approvedRegistrations] = await Promise.all([
    prisma.trainingParticipant.findMany({
      where: {
        trainingId,
        attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
      },
      select: { userId: true }
    }),
    prisma.trainingRegistration.findMany({
      where: {
        trainingId,
        registrationStatus: RegistrationStatus.APPROVED
      },
      select: { userId: true }
    })
  ])

  const ids = new Set<string>()
  for (const p of participants) if (p.userId) ids.add(p.userId)
  for (const r of approvedRegistrations) if (r.userId) ids.add(r.userId)
  if (excludeUserId) ids.delete(excludeUserId)

  return Array.from(ids)
}

async function notifyParticipantsOnAssignmentPublished(params: {
  trainingId: string
  trainingTitle: string
  assignmentId: string
  assignmentTitle: string
  category: AssignmentCategory
  weightPercent: number
  actorUserId: string
  actorName: string
  isUpdate?: boolean
}) {
  const userIds = await resolveTrainingRecipientUserIds(params.trainingId, params.actorUserId)
  if (userIds.length === 0) return

  const catLabel = ASSIGNMENT_CATEGORY_LABELS[params.category] ?? 'Tugas'
  const deepLink = `/participant/trainings/${params.trainingId}/learning/tasks/${params.assignmentId}`

  try {
    await NotificationService.create({
      scope: 'USERS',
      userIds,
      category: 'TRAINING_TASK',
      title: params.isUpdate
        ? `Tugas Diterbitkan (${catLabel}): ${params.assignmentTitle}`
        : `Tugas Baru (${catLabel}): ${params.assignmentTitle}`,
      subtitle: `${params.trainingTitle} • Bobot ${params.weightPercent}% • Oleh ${params.actorName}`,
      href: deepLink,
      hrefByPanel: {
        participant: deepLink
      },
      avatarIcon: params.category === 'FINAL_PROJECT' ? 'tabler-rocket' : 'tabler-checklist',
      avatarColor: params.category === 'FINAL_PROJECT' ? 'error' : 'primary',
      metadata: {
        trainingId: params.trainingId,
        assignmentId: params.assignmentId,
        category: params.category
      }
    })
  } catch (err) {
    console.error('[ASSIGNMENT_PUBLISH_NOTIFY_ERROR]:', err)
  }
}

async function fetchAssignmentComments(params: {
  trainingId: string
  assignmentId: string
  scope?: AssignmentCommentScope
  participantId?: string | null
}): Promise<AssignmentCommentDTO[]> {
  const [instructors, comments] = await Promise.all([
    prisma.trainingInstructor.findMany({
      where: { trainingId: params.trainingId },
      select: { trainerProfile: { select: { userId: true } } }
    }),
    prisma.trainingAssignmentComment.findMany({
      where: {
        assignmentId: params.assignmentId,
        ...(params.scope ? { scope: params.scope } : {}),
        ...(params.scope === AssignmentCommentScope.PRIVATE && params.participantId
          ? { participantId: params.participantId }
          : params.scope === AssignmentCommentScope.CLASS
            ? { participantId: null }
            : {})
      },
      orderBy: { createdAt: 'asc' },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            isPrimaryAdmin: true,
            profile: { select: { avatarUrl: true } },
            roles: {
              where: { role: { isActive: true } },
              select: { role: { select: { name: true } } }
            }
          }
        }
      }
    })
  ])

  const trainerUserIds = new Set(
    instructors.map(i => i.trainerProfile?.userId).filter((id): id is string => Boolean(id))
  )

  return comments.map(c => ({
    id: c.id,
    assignmentId: c.assignmentId,
    participantId: c.participantId ?? null,
    scope: c.scope,
    content: c.content,
    isReturnNote: c.isReturnNote,
    createdAt: c.createdAt.toISOString(),
    author: {
      id: c.author.id,
      fullName: c.author.fullName,
      avatarUrl: c.author.profile?.avatarUrl ?? null,
      roleLabel: resolveAuthorRoleLabel({
        isPrimaryAdmin: c.author.isPrimaryAdmin,
        roles: c.author.roles,
        trainerUserIds,
        authorId: c.author.id
      })
    }
  }))
}

async function resolveManagementAccess(userId: string, trainingKey: string) {
  const cleanKey = trainingKey?.trim()
  if (!cleanKey) {
    throw new AssignmentServiceError('ID pelatihan tidak valid.', 400)
  }

  const [actor, training] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        isPrimaryAdmin: true,
        roles: {
          where: { role: { isActive: true } },
          select: { role: { select: { name: true, panel: true } } }
        }
      }
    }),
    prisma.training.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id: cleanKey }, { slug: cleanKey }, { code: cleanKey }]
      },
      include: {
        instructors: {
          select: {
            trainerProfile: { select: { userId: true } }
          }
        },
        sessions: {
          orderBy: [{ sessionNumber: 'asc' }, { sessionDate: 'asc' }],
          select: { id: true, sessionNumber: true, title: true }
        }
      }
    })
  ])

  if (!actor) {
    throw new AssignmentServiceError('Akun pengguna tidak ditemukan.', 401)
  }

  if (!training) {
    throw new AssignmentServiceError('Pelatihan tidak ditemukan.', 404)
  }

  const roleNames = actor.roles.map(r => r.role.name.toUpperCase())
  const panels = actor.roles.map(r => String(r.role.panel).toUpperCase())

  const isAdmin =
    Boolean(actor.isPrimaryAdmin) ||
    panels.includes('ADMIN') ||
    roleNames.some(n => ['ADMIN', 'SUPER_ADMIN', 'ADMINISTRATOR'].includes(n))

  const isAssignedTrainer = training.instructors.some(
    inst => inst.trainerProfile?.userId === actor.id
  )

  const isStaff =
    panels.includes('STAFF') || roleNames.some(n => ['STAFF', 'PEGAWAI'].includes(n))

  if (isAdmin) {
    return {
      actor,
      training,
      actorRole: 'ADMIN' as AssignmentActorRole,
      canManage: true,
      isReadOnly: false
    }
  }

  if (isAssignedTrainer) {
    return {
      actor,
      training,
      actorRole: 'TRAINER' as AssignmentActorRole,
      canManage: true,
      isReadOnly: false
    }
  }

  if (isStaff) {
    return {
      actor,
      training,
      actorRole: 'STAFF' as AssignmentActorRole,
      canManage: false,
      isReadOnly: true
    }
  }

  throw new AssignmentServiceError(
    'Anda tidak memiliki izin mengakses modul tugas pelatihan ini.',
    403
  )
}

export const TrainingAssignmentsService = {
  async recalculateParticipantsTaskScores(trainingId: string, actorUserId?: string) {
    const [training, assignments, participants] = await Promise.all([
      prisma.training.findUnique({
        where: { id: trainingId },
        select: { id: true, passingScore: true }
      }),
      prisma.trainingAssignment.findMany({
        where: { trainingId, isPublished: true },
        select: { id: true, weightPercent: true, maxScore: true }
      }),
      prisma.trainingParticipant.findMany({
        where: {
          trainingId,
          attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
        },
        select: {
          id: true,
          assessments: {
            orderBy: { updatedAt: 'desc' },
            take: 1
          },
          assignmentSubmissions: {
            select: {
              assignmentId: true,
              score: true
            }
          }
        }
      })
    ])

    if (!training) return

    for (const part of participants) {
      const subMap = new Map(part.assignmentSubmissions.map(s => [s.assignmentId, s]))
      const { autoTaskScore } = computeWeightedTaskBreakdown(assignments, subMap)
      const existing = part.assessments[0] ?? null

      const manualTaskScore = toNum(existing?.manualTaskScore)
      const effectiveTaskScore = manualTaskScore ?? autoTaskScore
      const examScore = toNum(existing?.examScore)
      const practiceScore = toNum(existing?.practiceScore)
      const computedFinal = computeAutoGlobalFinalScore({
        effectiveTaskScore,
        examScore,
        practiceScore
      })

      const isManualFinal = existing?.finalScoreSource === 'MANUAL'
      const manualFinalScore = toNum(existing?.manualFinalScore)
      const nextFinal =
        isManualFinal && manualFinalScore !== null ? manualFinalScore : computedFinal

      const { isPassed, gradeLabel } = computeGradeLabel(nextFinal, training.passingScore)

      if (existing) {
        await prisma.trainingAssessment.update({
          where: { id: existing.id },
          data: {
            autoTaskScore,
            taskScore: effectiveTaskScore,
            finalScore: nextFinal,
            gradeLabel,
            isPassed,
            status:
              nextFinal === null
                ? AssessmentStatus.DRAFT
                : isPassed
                  ? AssessmentStatus.PASSED
                  : AssessmentStatus.SUBMITTED
          }
        })
      } else if (autoTaskScore !== null) {
        await prisma.trainingAssessment.create({
          data: {
            trainingId,
            participantId: part.id,
            autoTaskScore,
            taskScore: autoTaskScore,
            finalScore: nextFinal,
            gradeLabel,
            isPassed,
            status:
              nextFinal === null
                ? AssessmentStatus.DRAFT
                : isPassed
                  ? AssessmentStatus.PASSED
                  : AssessmentStatus.SUBMITTED,
            gradedById: actorUserId ?? null,
            gradedAt: new Date()
          }
        })
      }
    }
  },

  async getWorkspaceData(
    userId: string,
    trainingId: string
  ): Promise<TrainingAssignmentsWorkspaceDTO> {
    const access = await resolveManagementAccess(userId, trainingId)
    const { training } = access

    const [assignments, participants] = await Promise.all([
      prisma.trainingAssignment.findMany({
        where: { trainingId: training.id },
        orderBy: [{ isPublished: 'desc' }, { createdAt: 'asc' }],
        include: {
          session: { select: { sessionNumber: true, title: true } },
          createdBy: { select: { fullName: true } },
          submissions: {
            include: {
              gradedBy: { select: { fullName: true } }
            }
          },
          comments: {
            select: {
              scope: true,
              participantId: true
            }
          }
        }
      }),
      prisma.trainingParticipant.findMany({
        where: {
          trainingId: training.id,
          attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
        },
        orderBy: { joinedAt: 'asc' },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              profile: { select: { avatarUrl: true } },
              participantProfile: {
                select: {
                  participantCode: true,
                  institution: true,
                  businessName: true
                }
              }
            }
          },
          assessments: {
            orderBy: { updatedAt: 'desc' },
            take: 1,
            include: {
              gradedBy: { select: { fullName: true } }
            }
          },
          assignmentSubmissions: {
            include: {
              gradedBy: { select: { fullName: true } }
            }
          }
        }
      })
    ])

    const activeParticipantIds = new Set(participants.map(p => p.id))
    const totalParticipants = participants.length

    const mappedAssignments: TrainingAssignmentDTO[] = assignments.map(a => {
      const relevantSubs = a.submissions.filter(s => activeParticipantIds.has(s.participantId))
      const submittedCount = relevantSubs.filter(
        s => s.status === 'SUBMITTED' || s.status === 'GRADED' || s.status === 'REVISION_REQUESTED'
      ).length
      const gradedCount = relevantSubs.filter(
        s => s.status === 'GRADED' && s.score !== null
      ).length
      const revisionCount = relevantSubs.filter(s => s.status === 'REVISION_REQUESTED').length
      const classCommentsCount = a.comments.filter(c => c.scope === AssignmentCommentScope.CLASS).length

      return {
        id: a.id,
        trainingId: a.trainingId,
        sessionId: a.sessionId ?? null,
        sessionTitle: a.session ? `Sesi ${a.session.sessionNumber}: ${a.session.title}` : null,
        title: a.title,
        description: a.description ?? null,
        category: a.category,
        weightPercent: Number(a.weightPercent),
        maxScore: a.maxScore,
        dueDate: a.dueDate ? a.dueDate.toISOString() : null,
        attachmentUrl: a.attachmentUrl ?? null,
        attachmentName: a.attachmentName ?? null,
        attachmentMime: a.attachmentMime ?? null,
        attachmentSize: a.attachmentSize ?? null,
        isPublished: a.isPublished,
        allowResubmit: a.allowResubmit,
        createdByName: a.createdBy?.fullName ?? null,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
        submittedCount,
        gradedCount,
        revisionCount,
        classCommentsCount,
        totalParticipants
      }
    })

    const publishedAssignments = assignments.filter(a => a.isPublished)
    const totalPublishedWeight = Number(
      publishedAssignments.reduce((sum, a) => sum + Number(a.weightPercent || 0), 0).toFixed(2)
    )

    const submissions: AssignmentSubmissionRowDTO[] = []
    for (const a of assignments) {
      const subMap = new Map(a.submissions.map(s => [s.participantId, s]))
      const privateCommentCounts = new Map<string, number>()
      for (const c of a.comments) {
        if (c.scope === AssignmentCommentScope.PRIVATE && c.participantId) {
          privateCommentCounts.set(c.participantId, (privateCommentCounts.get(c.participantId) ?? 0) + 1)
        }
      }
      for (const p of participants) {
        const sub = subMap.get(p.id) ?? null
        submissions.push({
          submissionId: sub?.id ?? null,
          assignmentId: a.id,
          participantId: p.id,
          userId: p.userId,
          fullName: p.user.fullName,
          participantCode: p.user.participantProfile?.participantCode ?? null,
          avatarUrl: p.user.profile?.avatarUrl ?? null,
          institution:
            p.user.participantProfile?.businessName ||
            p.user.participantProfile?.institution ||
            null,
          status: sub?.status ?? AssignmentSubmissionStatus.PENDING,
          notes: sub?.notes ?? null,
          fileUrl: sub?.fileUrl ?? null,
          fileName: sub?.fileName ?? null,
          fileMime: sub?.fileMime ?? null,
          fileSize: sub?.fileSize ?? null,
          score: toNum(sub?.score),
          feedback: sub?.feedback ?? null,
          submittedAt: sub?.submittedAt ? sub.submittedAt.toISOString() : null,
          gradedAt: sub?.gradedAt ? sub.gradedAt.toISOString() : null,
          gradedByName: sub?.gradedBy?.fullName ?? null,
          privateCommentsCount: privateCommentCounts.get(p.id) ?? 0
        })
      }
    }

    const participantsMatrix: ParticipantGlobalScoreMatrixRow[] = participants.map(p => {
      const subMap = new Map(p.assignmentSubmissions.map(s => [s.assignmentId, s]))
      const { autoTaskScore, contributions } = computeWeightedTaskBreakdown(
        publishedAssignments,
        subMap
      )

      const assessment = p.assessments[0] ?? null
      const savedAutoTask = toNum(assessment?.autoTaskScore) ?? autoTaskScore
      const manualTaskScore = toNum(assessment?.manualTaskScore)
      const effectiveTaskScore = manualTaskScore ?? savedAutoTask ?? toNum(assessment?.taskScore)
      const examScore = toNum(assessment?.examScore)
      const practiceScore = toNum(assessment?.practiceScore)

      const computedFinalScore = computeAutoGlobalFinalScore({
        effectiveTaskScore,
        examScore,
        practiceScore
      })

      const manualFinalScore = toNum(assessment?.manualFinalScore)
      const finalScoreSource =
        assessment?.finalScoreSource === 'MANUAL' && manualFinalScore !== null ? 'MANUAL' : 'AUTO'
      const finalScore =
        finalScoreSource === 'MANUAL'
          ? manualFinalScore
          : toNum(assessment?.finalScore) ?? computedFinalScore

      const { gradeLabel, isPassed } = computeGradeLabel(finalScore, training.passingScore)

      const submissionsByAssignment: ParticipantGlobalScoreMatrixRow['submissionsByAssignment'] = {}
      for (const a of assignments) {
        const sub = subMap.get(a.id) ?? null
        submissionsByAssignment[a.id] = {
          submissionId: sub?.id ?? null,
          status: sub?.status ?? AssignmentSubmissionStatus.PENDING,
          score: toNum(sub?.score),
          weightedContribution: contributions.get(a.id) ?? 0,
          fileUrl: sub?.fileUrl ?? null,
          fileName: sub?.fileName ?? null,
          fileMime: sub?.fileMime ?? null,
          submittedAt: sub?.submittedAt ? sub.submittedAt.toISOString() : null,
          feedback: sub?.feedback ?? null
        }
      }

      return {
        participantId: p.id,
        userId: p.userId,
        fullName: p.user.fullName,
        email: p.user.email ?? null,
        participantCode: p.user.participantProfile?.participantCode ?? null,
        avatarUrl: p.user.profile?.avatarUrl ?? null,
        institution:
          p.user.participantProfile?.businessName ||
          p.user.participantProfile?.institution ||
          null,
        submissionsByAssignment,
        autoTaskScore: savedAutoTask,
        manualTaskScore,
        effectiveTaskScore,
        examScore,
        practiceScore,
        computedFinalScore,
        manualFinalScore,
        finalScore,
        finalScoreSource,
        manualOverrideReason: assessment?.manualOverrideReason ?? null,
        gradeLabel: assessment?.gradeLabel ?? gradeLabel,
        isPassed: assessment?.isPassed ?? isPassed,
        feedback: assessment?.feedback ?? null,
        gradedByName: assessment?.gradedBy?.fullName ?? null,
        gradedAt: assessment?.gradedAt ? assessment.gradedAt.toISOString() : null
      }
    })

    return {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        passingScore: training.passingScore
      },
      permissions: {
        actorRole: access.actorRole,
        canManage: access.canManage,
        isReadOnly: access.isReadOnly
      },
      sessions: training.sessions,
      weightSummary: {
        publishedCount: publishedAssignments.length,
        draftCount: assignments.length - publishedAssignments.length,
        totalPublishedWeight,
        isBalanced100: Math.abs(totalPublishedWeight - 100) < 0.01,
        remainingWeight: Number((100 - totalPublishedWeight).toFixed(2))
      },
      assignments: mappedAssignments,
      submissions,
      participantsMatrix
    }
  },

  async createAssignment(
    userId: string,
    trainingId: string,
    input: {
      title: string
      description?: string | null
      category?: AssignmentCategory
      weightPercent?: number
      maxScore?: number
      sessionId?: string | null
      dueDate?: string | null
      attachmentUrl?: string | null
      attachmentName?: string | null
      attachmentMime?: string | null
      attachmentSize?: number | null
      isPublished?: boolean
      allowResubmit?: boolean
    }
  ) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai hanya memiliki akses lihat (read-only) untuk tugas pelatihan.',
        403
      )
    }

    const title = String(input.title ?? '').trim()
    if (!title) {
      throw new AssignmentServiceError('Judul tugas wajib diisi.', 400)
    }

    const weightPercent = clampScore(Number(input.weightPercent ?? 10), 100)
    const maxScore = Math.min(100, Math.max(10, Math.round(Number(input.maxScore ?? 100))))

    if (input.attachmentSize && input.attachmentSize > MAX_ATTACHMENT_BYTES) {
      throw new AssignmentServiceError('Lampiran tugas maksimal 5 MB.', 400)
    }

    const parsedDue =
      input.dueDate && !Number.isNaN(new Date(input.dueDate).getTime())
        ? new Date(input.dueDate)
        : null

    const created = await prisma.trainingAssignment.create({
      data: {
        trainingId: access.training.id,
        sessionId: input.sessionId?.trim() || null,
        title,
        description: input.description?.trim() || null,
        category: input.category || AssignmentCategory.SMALL_TASK,
        weightPercent,
        maxScore,
        dueDate: parsedDue,
        attachmentUrl: input.attachmentUrl?.trim() || null,
        attachmentName: input.attachmentName?.trim() || null,
        attachmentMime: input.attachmentMime?.trim() || null,
        attachmentSize: input.attachmentSize ?? null,
        isPublished: input.isPublished ?? true,
        allowResubmit: input.allowResubmit ?? true,
        createdById: access.actor.id,
        updatedById: access.actor.id
      }
    })

    await this.recalculateParticipantsTaskScores(access.training.id, access.actor.id)

    await prisma.trainingHistory
      .create({
        data: {
          trainingId: access.training.id,
          action: TrainingHistoryAction.UPDATED,
          newValue: {
            _module: 'Tugas',
            _action: 'Tugas pelatihan ditambahkan',
            title: created.title,
            weightPercent
          },
          description: `Menambahkan tugas "${created.title}" dengan bobot ${weightPercent}% pada komponen tugas.`,
          changedById: access.actor.id,
          changedByName: access.actor.fullName
        }
      })
      .catch(() => undefined)

    if (created.isPublished) {
      await notifyParticipantsOnAssignmentPublished({
        trainingId: access.training.id,
        trainingTitle: access.training.title,
        assignmentId: created.id,
        assignmentTitle: created.title,
        category: created.category,
        weightPercent,
        actorUserId: access.actor.id,
        actorName: access.actor.fullName
      })
    }

    return this.getWorkspaceData(userId, access.training.id)
  },

  async updateAssignment(
    userId: string,
    trainingId: string,
    assignmentId: string,
    input: Partial<{
      title: string
      description: string | null
      category: AssignmentCategory
      weightPercent: number
      maxScore: number
      sessionId: string | null
      dueDate: string | null
      attachmentUrl: string | null
      attachmentName: string | null
      attachmentMime: string | null
      attachmentSize: number | null
      isPublished: boolean
      allowResubmit: boolean
    }>
  ) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai hanya memiliki akses lihat (read-only) untuk tugas pelatihan.',
        403
      )
    }

    const existing = await prisma.trainingAssignment.findFirst({
      where: { id: assignmentId, trainingId: access.training.id }
    })
    if (!existing) {
      throw new AssignmentServiceError('Tugas tidak ditemukan.', 404)
    }

    const parsedDue =
      input.dueDate === undefined
        ? existing.dueDate
        : input.dueDate && !Number.isNaN(new Date(input.dueDate).getTime())
          ? new Date(input.dueDate)
          : null

    const updated = await prisma.trainingAssignment.update({
      where: { id: existing.id },
      data: {
        title: input.title !== undefined ? String(input.title).trim() || existing.title : existing.title,
        description:
          input.description !== undefined ? input.description?.trim() || null : existing.description,
        category: input.category ?? existing.category,
        weightPercent:
          input.weightPercent !== undefined
            ? clampScore(Number(input.weightPercent), 100)
            : existing.weightPercent,
        maxScore:
          input.maxScore !== undefined
            ? Math.min(100, Math.max(10, Math.round(Number(input.maxScore))))
            : existing.maxScore,
        sessionId: input.sessionId !== undefined ? input.sessionId || null : existing.sessionId,
        dueDate: parsedDue,
        attachmentUrl:
          input.attachmentUrl !== undefined ? input.attachmentUrl || null : existing.attachmentUrl,
        attachmentName:
          input.attachmentName !== undefined ? input.attachmentName || null : existing.attachmentName,
        attachmentMime:
          input.attachmentMime !== undefined ? input.attachmentMime || null : existing.attachmentMime,
        attachmentSize:
          input.attachmentSize !== undefined ? input.attachmentSize : existing.attachmentSize,
        isPublished: input.isPublished !== undefined ? Boolean(input.isPublished) : existing.isPublished,
        allowResubmit:
          input.allowResubmit !== undefined ? Boolean(input.allowResubmit) : existing.allowResubmit,
        updatedById: access.actor.id
      }
    })

    await this.recalculateParticipantsTaskScores(access.training.id, access.actor.id)

    if (!existing.isPublished && updated.isPublished) {
      await notifyParticipantsOnAssignmentPublished({
        trainingId: access.training.id,
        trainingTitle: access.training.title,
        assignmentId: updated.id,
        assignmentTitle: updated.title,
        category: updated.category,
        weightPercent: Number(updated.weightPercent),
        actorUserId: access.actor.id,
        actorName: access.actor.fullName,
        isUpdate: true
      })
    }

    return this.getWorkspaceData(userId, access.training.id)
  },

  async deleteAssignment(userId: string, trainingId: string, assignmentId: string) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai hanya memiliki akses lihat (read-only) untuk tugas pelatihan.',
        403
      )
    }

    const existing = await prisma.trainingAssignment.findFirst({
      where: { id: assignmentId, trainingId: access.training.id }
    })
    if (!existing) {
      throw new AssignmentServiceError('Tugas tidak ditemukan.', 404)
    }

    await prisma.trainingAssignment.delete({
      where: { id: existing.id }
    })

    await this.recalculateParticipantsTaskScores(access.training.id, access.actor.id)

    return this.getWorkspaceData(userId, access.training.id)
  },

  async rebalanceWeightsEvenly(userId: string, trainingId: string) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai hanya memiliki akses lihat (read-only) untuk tugas pelatihan.',
        403
      )
    }

    const published = await prisma.trainingAssignment.findMany({
      where: { trainingId: access.training.id, isPublished: true },
      orderBy: { createdAt: 'asc' },
      select: { id: true }
    })

    if (published.length > 0) {
      const base = Math.floor((100 / published.length) * 100) / 100
      const remainder = Number((100 - base * published.length).toFixed(2))

      await prisma.$transaction(
        published.map((item, idx) =>
          prisma.trainingAssignment.update({
            where: { id: item.id },
            data: {
              weightPercent: idx === published.length - 1 ? Number((base + remainder).toFixed(2)) : base,
              updatedById: access.actor.id
            }
          })
        )
      )

      await this.recalculateParticipantsTaskScores(access.training.id, access.actor.id)
    }

    return this.getWorkspaceData(userId, access.training.id)
  },

  async gradeSubmission(
    userId: string,
    trainingId: string,
    assignmentId: string,
    input: {
      participantId: string
      score: number | null
      feedback?: string | null
      status?: AssignmentSubmissionStatus
    }
  ) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai hanya memiliki akses lihat (read-only) untuk menilai tugas.',
        403
      )
    }

    const assignment = await prisma.trainingAssignment.findFirst({
      where: { id: assignmentId, trainingId: access.training.id }
    })
    if (!assignment) {
      throw new AssignmentServiceError('Tugas tidak ditemukan.', 404)
    }

    const participant = await prisma.trainingParticipant.findFirst({
      where: {
        id: input.participantId,
        trainingId: access.training.id,
        attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
      },
      select: { id: true, userId: true }
    })
    if (!participant) {
      throw new AssignmentServiceError('Peserta pelatihan tidak ditemukan.', 404)
    }

    const cleanScore =
      input.score === null || input.score === undefined
        ? null
        : clampScore(Number(input.score), assignment.maxScore || 100)

    const nextStatus =
      input.status ||
      (cleanScore !== null ? AssignmentSubmissionStatus.GRADED : AssignmentSubmissionStatus.REVISION_REQUESTED)

    const cleanFeedback = input.feedback?.trim() || null
    if (nextStatus === AssignmentSubmissionStatus.REVISION_REQUESTED && !cleanFeedback) {
      throw new AssignmentServiceError(
        'Tuliskan alasan pengembalian tugas pada komentar pribadi agar peserta mengetahui bagian yang perlu diperbaiki.',
        400
      )
    }

    await prisma.trainingAssignmentSubmission.upsert({
      where: {
        assignmentId_participantId: {
          assignmentId: assignment.id,
          participantId: participant.id
        }
      },
      update: {
        score: cleanScore,
        feedback: cleanFeedback,
        status: nextStatus,
        gradedAt: new Date(),
        gradedById: access.actor.id
      },
      create: {
        assignmentId: assignment.id,
        participantId: participant.id,
        score: cleanScore,
        feedback: cleanFeedback,
        status: nextStatus,
        submittedAt: new Date(),
        gradedAt: new Date(),
        gradedById: access.actor.id
      }
    })

    if (nextStatus === AssignmentSubmissionStatus.REVISION_REQUESTED && cleanFeedback) {
      await prisma.trainingAssignmentComment.create({
        data: {
          assignmentId: assignment.id,
          participantId: participant.id,
          authorUserId: access.actor.id,
          scope: AssignmentCommentScope.PRIVATE,
          isReturnNote: true,
          content: cleanFeedback
        }
      })
    }

    await this.recalculateParticipantsTaskScores(access.training.id, access.actor.id)

    try {
      const detailHref = `/participant/trainings/${access.training.id}/learning/tasks/${assignment.id}`
      await NotificationService.create({
        scope: 'USER',
        userId: participant.userId,
        category: 'TRAINING_TASK_GRADED',
        title:
          nextStatus === AssignmentSubmissionStatus.REVISION_REQUESTED
            ? `Tugas Dikembalikan: ${assignment.title}`
            : `Nilai Tugas Keluar: ${assignment.title}`,
        subtitle:
          nextStatus === AssignmentSubmissionStatus.REVISION_REQUESTED
            ? `${access.actor.fullName}: "${cleanFeedback || 'Silakan perbaiki dan kumpulkan ulang.'}"`
            : cleanScore !== null
              ? `Skor: ${cleanScore}/${assignment.maxScore} · Bobot ${Number(assignment.weightPercent)}%`
              : cleanFeedback || 'Penilaian tugas telah diperbarui.',
        href: detailHref,
        hrefByPanel: {
          participant: detailHref
        },
        avatarIcon:
          nextStatus === AssignmentSubmissionStatus.REVISION_REQUESTED
            ? 'tabler-arrow-back-up'
            : 'tabler-award',
        avatarColor:
          nextStatus === AssignmentSubmissionStatus.REVISION_REQUESTED ? 'warning' : 'success'
      })
    } catch (err) {
      console.error('[ASSIGNMENT_GRADE_NOTIFY_ERROR]:', err)
    }

    return this.getWorkspaceData(userId, access.training.id)
  },

  async updateParticipantGlobalScore(
    userId: string,
    trainingId: string,
    participantId: string,
    input: {
      useAutoTaskScore?: boolean
      manualTaskScore?: number | null
      examScore?: number | null
      practiceScore?: number | null
      finalScoreSource?: 'AUTO' | 'MANUAL'
      manualFinalScore?: number | null
      manualOverrideReason?: string | null
      feedback?: string | null
    }
  ) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai tidak memiliki izin mengubah nilai peserta.',
        403
      )
    }

    const participant = await prisma.trainingParticipant.findFirst({
      where: {
        id: participantId,
        trainingId: access.training.id,
        attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
      },
      include: {
        user: { select: { id: true, fullName: true } },
        assessments: { orderBy: { updatedAt: 'desc' }, take: 1 },
        assignmentSubmissions: { select: { assignmentId: true, score: true } }
      }
    })

    if (!participant) {
      throw new AssignmentServiceError('Peserta pelatihan tidak ditemukan.', 404)
    }

    const publishedAssignments = await prisma.trainingAssignment.findMany({
      where: { trainingId: access.training.id, isPublished: true },
      select: { id: true, weightPercent: true, maxScore: true }
    })

    const subMap = new Map(participant.assignmentSubmissions.map(s => [s.assignmentId, s]))
    const { autoTaskScore } = computeWeightedTaskBreakdown(publishedAssignments, subMap)

    const existing = participant.assessments[0] ?? null
    const manualTaskScore = input.useAutoTaskScore
      ? null
      : input.manualTaskScore !== undefined
        ? input.manualTaskScore === null
          ? null
          : clampScore(Number(input.manualTaskScore))
        : toNum(existing?.manualTaskScore)

    const effectiveTaskScore = manualTaskScore ?? autoTaskScore
    const examScore =
      input.examScore !== undefined
        ? input.examScore === null
          ? null
          : clampScore(Number(input.examScore))
        : toNum(existing?.examScore)
    const practiceScore =
      input.practiceScore !== undefined
        ? input.practiceScore === null
          ? null
          : clampScore(Number(input.practiceScore))
        : toNum(existing?.practiceScore)

    const computedFinal = computeAutoGlobalFinalScore({
      effectiveTaskScore,
      examScore,
      practiceScore
    })

    const nextSource: 'AUTO' | 'MANUAL' =
      input.finalScoreSource === 'MANUAL' && input.manualFinalScore !== null && input.manualFinalScore !== undefined
        ? 'MANUAL'
        : 'AUTO'

    const manualFinalScore =
      nextSource === 'MANUAL' ? clampScore(Number(input.manualFinalScore)) : null

    const finalScore = nextSource === 'MANUAL' ? manualFinalScore : computedFinal
    const { isPassed, gradeLabel } = computeGradeLabel(finalScore, access.training.passingScore)

    await prisma.$transaction(async tx => {
      await tx.trainingAssessment.upsert({
        where: {
          trainingId_participantId: {
            trainingId: access.training.id,
            participantId: participant.id
          }
        },
        update: {
          autoTaskScore,
          manualTaskScore,
          taskScore: effectiveTaskScore,
          examScore,
          practiceScore,
          manualFinalScore,
          finalScoreSource: nextSource,
          manualOverrideReason:
            nextSource === 'MANUAL' ? input.manualOverrideReason?.trim() || null : null,
          finalScore,
          gradeLabel,
          isPassed,
          status:
            finalScore === null
              ? AssessmentStatus.DRAFT
              : isPassed
                ? AssessmentStatus.PASSED
                : AssessmentStatus.SUBMITTED,
          feedback:
            input.feedback !== undefined ? input.feedback?.trim() || null : existing?.feedback ?? null,
          gradedById: access.actor.id,
          gradedAt: new Date()
        },
        create: {
          trainingId: access.training.id,
          participantId: participant.id,
          autoTaskScore,
          manualTaskScore,
          taskScore: effectiveTaskScore,
          examScore,
          practiceScore,
          manualFinalScore,
          finalScoreSource: nextSource,
          manualOverrideReason:
            nextSource === 'MANUAL' ? input.manualOverrideReason?.trim() || null : null,
          finalScore,
          gradeLabel,
          isPassed,
          status:
            finalScore === null
              ? AssessmentStatus.DRAFT
              : isPassed
                ? AssessmentStatus.PASSED
                : AssessmentStatus.SUBMITTED,
          feedback: input.feedback?.trim() || null,
          gradedById: access.actor.id,
          gradedAt: new Date()
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: access.training.id,
          action: TrainingHistoryAction.ASSESSMENT_GRADED,
          newValue: {
            _module: 'Penilaian',
            _action: nextSource === 'MANUAL' ? 'Nilai akhir manual disimpan' : 'Nilai otomatis diperbarui',
            participantId: participant.id,
            autoTaskScore,
            manualTaskScore,
            finalScore,
            finalScoreSource: nextSource
          },
          description: `Memperbarui penilaian ${participant.user.fullName} (Nilai Akhir: ${finalScore ?? '-'} · Sumber: ${nextSource === 'MANUAL' ? 'Manual Pelatih' : 'Otomatis Tugas & Komponen'}).`,
          changedById: access.actor.id,
          changedByName: access.actor.fullName
        }
      })
    })

    return this.getWorkspaceData(userId, access.training.id)
  },

  async getParticipantTasksData(
    userId: string,
    trainingId: string
  ): Promise<ParticipantTasksPageDTO> {
    const cleanId = trainingId?.trim()
    if (!cleanId) {
      throw new AssignmentServiceError('ID pelatihan tidak valid.', 400)
    }

    const training = await prisma.training.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id: cleanId }, { slug: cleanId }, { code: cleanId }]
      },
      select: {
        id: true,
        code: true,
        title: true,
        batchLabel: true,
        passingScore: true
      }
    })

    if (!training) {
      throw new AssignmentServiceError('Pelatihan tidak ditemukan.', 404)
    }

    const [participant, registration] = await Promise.all([
      prisma.trainingParticipant.findUnique({
        where: { trainingId_userId: { trainingId: training.id, userId } },
        include: {
          assessments: {
            orderBy: { updatedAt: 'desc' },
            take: 1
          },
          assignmentSubmissions: {
            include: {
              gradedBy: { select: { fullName: true } }
            }
          }
        }
      }),
      prisma.trainingRegistration.findUnique({
        where: { trainingId_userId: { trainingId: training.id, userId } }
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
      throw new AssignmentServiceError(
        'Kamu belum terdaftar sebagai peserta aktif pelatihan ini.',
        403
      )
    }

    const publishedAssignments = await prisma.trainingAssignment.findMany({
      where: { trainingId: training.id, isPublished: true },
      orderBy: [{ createdAt: 'asc' }],
      include: {
        session: { select: { sessionNumber: true, title: true } },
        createdBy: { select: { fullName: true } },
        comments: {
          where: {
            OR: [
              { scope: AssignmentCommentScope.CLASS },
              { scope: AssignmentCommentScope.PRIVATE, participantId: participant.id }
            ]
          },
          select: { scope: true }
        }
      }
    })

    const subMap = new Map(participant.assignmentSubmissions.map(s => [s.assignmentId, s]))
    const { autoTaskScore, totalWeight, contributions } = computeWeightedTaskBreakdown(
      publishedAssignments,
      subMap
    )

    const assessment = participant.assessments[0] ?? null
    const savedAutoTask = toNum(assessment?.autoTaskScore) ?? autoTaskScore
    const manualTaskScore = toNum(assessment?.manualTaskScore)
    const effectiveTaskScore = manualTaskScore ?? savedAutoTask ?? toNum(assessment?.taskScore)
    const examScore = toNum(assessment?.examScore)
    const practiceScore = toNum(assessment?.practiceScore)
    const computedFinalScore = computeAutoGlobalFinalScore({
      effectiveTaskScore,
      examScore,
      practiceScore
    })
    const manualFinalScore = toNum(assessment?.manualFinalScore)
    const finalScoreSource =
      assessment?.finalScoreSource === 'MANUAL' && manualFinalScore !== null ? 'MANUAL' : 'AUTO'
    const finalScore =
      finalScoreSource === 'MANUAL'
        ? manualFinalScore
        : toNum(assessment?.finalScore) ?? computedFinalScore
    const { gradeLabel, isPassed } = computeGradeLabel(finalScore, training.passingScore)

    return {
      training: {
        id: training.id,
        code: training.code,
        title: training.title,
        batchLabel: training.batchLabel,
        passingScore: training.passingScore
      },
      participant: {
        participantId: participant.id
      },
      weightSummary: {
        publishedCount: publishedAssignments.length,
        totalPublishedWeight: totalWeight
      },
      scoreSummary: {
        autoTaskScore: savedAutoTask,
        manualTaskScore,
        effectiveTaskScore,
        examScore,
        practiceScore,
        computedFinalScore,
        manualFinalScore,
        finalScore,
        finalScoreSource,
        manualOverrideReason: assessment?.manualOverrideReason ?? null,
        gradeLabel: assessment?.gradeLabel ?? gradeLabel,
        isPassed: assessment?.isPassed ?? isPassed,
        feedback: assessment?.feedback ?? null
      },
      assignments: publishedAssignments.map(a => {
        const sub = subMap.get(a.id) ?? null
        return {
          id: a.id,
          sessionTitle: a.session ? `Sesi ${a.session.sessionNumber}: ${a.session.title}` : null,
          title: a.title,
          description: a.description ?? null,
          category: a.category,
          weightPercent: Number(a.weightPercent),
          maxScore: a.maxScore,
          dueDate: a.dueDate ? a.dueDate.toISOString() : null,
          attachmentUrl: a.attachmentUrl ?? null,
          attachmentName: a.attachmentName ?? null,
          attachmentMime: a.attachmentMime ?? null,
          attachmentSize: a.attachmentSize ?? null,
          allowResubmit: a.allowResubmit,
          classCommentCount: a.comments.filter(c => c.scope === AssignmentCommentScope.CLASS).length,
          privateCommentCount: a.comments.filter(c => c.scope === AssignmentCommentScope.PRIVATE).length,
          submission: sub
            ? {
                id: sub.id,
                status: sub.status,
                notes: sub.notes ?? null,
                fileUrl: sub.fileUrl ?? null,
                fileName: sub.fileName ?? null,
                fileMime: sub.fileMime ?? null,
                fileSize: sub.fileSize ?? null,
                score: toNum(sub.score),
                weightedContribution: contributions.get(a.id) ?? 0,
                feedback: sub.feedback ?? null,
                submittedAt: sub.submittedAt.toISOString(),
                gradedAt: sub.gradedAt ? sub.gradedAt.toISOString() : null,
                gradedByName: sub.gradedBy?.fullName ?? null
              }
            : null
        }
      })
    }
  },

  async submitParticipantTask(
    userId: string,
    trainingId: string,
    assignmentId: string,
    input: {
      notes?: string | null
      fileUrl?: string | null
      fileName?: string | null
      fileMime?: string | null
      fileSize?: number | null
    }
  ) {
    const pageData = await this.getParticipantTasksData(userId, trainingId)
    const targetAssignment = pageData.assignments.find(a => a.id === assignmentId)
    if (!targetAssignment) {
      throw new AssignmentServiceError('Tugas tidak ditemukan atau belum dipublikasikan.', 404)
    }

    const existingSub = targetAssignment.submission
    if (
      existingSub &&
      existingSub.status === AssignmentSubmissionStatus.GRADED &&
      !targetAssignment.allowResubmit
    ) {
      throw new AssignmentServiceError(
        'Tugas ini sudah dinilai dan pengumpulan ulang dinonaktifkan oleh pelatih.',
        400
      )
    }

    const cleanNotes = input.notes?.trim() || null
    const cleanFileUrl = input.fileUrl?.trim() || null
    if (!cleanNotes && !cleanFileUrl) {
      throw new AssignmentServiceError(
        'Unggah gambar/dokumen PDF atau tuliskan catatan jawaban sebelum mengirim.',
        400
      )
    }

    if (input.fileSize && input.fileSize > MAX_ATTACHMENT_BYTES) {
      throw new AssignmentServiceError('Ukuran berkas tugas maksimal 5 MB.', 400)
    }

    await prisma.trainingAssignmentSubmission.upsert({
      where: {
        assignmentId_participantId: {
          assignmentId: targetAssignment.id,
          participantId: pageData.participant.participantId
        }
      },
      update: {
        notes: cleanNotes,
        fileUrl: cleanFileUrl,
        fileName: input.fileName?.trim() || null,
        fileMime: input.fileMime?.trim() || null,
        fileSize: input.fileSize ?? null,
        status: AssignmentSubmissionStatus.SUBMITTED,
        submittedAt: new Date()
      },
      create: {
        assignmentId: targetAssignment.id,
        participantId: pageData.participant.participantId,
        notes: cleanNotes,
        fileUrl: cleanFileUrl,
        fileName: input.fileName?.trim() || null,
        fileMime: input.fileMime?.trim() || null,
        fileSize: input.fileSize ?? null,
        status: AssignmentSubmissionStatus.SUBMITTED,
        submittedAt: new Date()
      }
    })

    // Notify assigned instructors
    const [participantUser, instructors] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } }),
      prisma.trainingInstructor.findMany({
        where: { trainingId: pageData.training.id },
        select: { trainerProfile: { select: { userId: true } } }
      })
    ])

    const trainerIds = instructors
      .map(i => i.trainerProfile?.userId)
      .filter((id): id is string => Boolean(id))

    if (trainerIds.length > 0) {
      try {
        await NotificationService.create({
          scope: 'USERS',
          userIds: trainerIds,
          category: 'TRAINING_TASK_SUBMITTED',
          title: `Pengumpulan Tugas: ${targetAssignment.title}`,
          subtitle: `${participantUser?.fullName || 'Peserta'} mengumpulkan jawaban tugas.`,
          href: `/trainer/trainings/${pageData.training.id}/tasks`,
          hrefByPanel: {
            trainer: `/trainer/trainings/${pageData.training.id}/tasks`,
            admin: `/admin/trainings/${pageData.training.id}?tab=tasks`
          },
          avatarIcon: 'tabler-file-upload',
          avatarColor: 'info'
        })
      } catch (err) {
        console.error('[ASSIGNMENT_SUBMIT_NOTIFY_ERROR]:', err)
      }
    }

    return this.getParticipantTasksData(userId, pageData.training.id)
  },

  async getParticipantAssignmentDetail(
    userId: string,
    trainingId: string,
    assignmentId: string
  ): Promise<ParticipantAssignmentDetailDTO> {
    const pageData = await this.getParticipantTasksData(userId, trainingId)
    const found = pageData.assignments.find(a => a.id === assignmentId)

    if (!found) {
      throw new AssignmentServiceError('Tugas tidak ditemukan atau belum dipublikasikan.', 404)
    }

    const [rawAssignment, classComments, privateComments] = await Promise.all([
      prisma.trainingAssignment.findUnique({
        where: { id: found.id },
        select: {
          createdAt: true,
          createdBy: { select: { fullName: true } }
        }
      }),
      fetchAssignmentComments({
        trainingId: pageData.training.id,
        assignmentId: found.id,
        scope: AssignmentCommentScope.CLASS
      }),
      fetchAssignmentComments({
        trainingId: pageData.training.id,
        assignmentId: found.id,
        scope: AssignmentCommentScope.PRIVATE,
        participantId: pageData.participant.participantId
      })
    ])

    return {
      training: pageData.training,
      participant: pageData.participant,
      scoreSummary: pageData.scoreSummary,
      assignment: {
        ...found,
        createdAt: rawAssignment?.createdAt.toISOString() ?? new Date().toISOString(),
        createdByName: rawAssignment?.createdBy?.fullName ?? null
      },
      classComments,
      privateComments
    }
  },

  async unsubmitParticipantTask(
    userId: string,
    trainingId: string,
    assignmentId: string
  ): Promise<ParticipantAssignmentDetailDTO> {
    const pageData = await this.getParticipantTasksData(userId, trainingId)
    const target = pageData.assignments.find(a => a.id === assignmentId)

    if (!target || !target.submission) {
      throw new AssignmentServiceError('Pengumpulan tugas tidak ditemukan.', 404)
    }

    if (target.submission.status === AssignmentSubmissionStatus.GRADED) {
      throw new AssignmentServiceError(
        'Tugas yang sudah dinilai tidak dapat dibatalkan pengirimannya.',
        400
      )
    }

    await prisma.trainingAssignmentSubmission.delete({
      where: { id: target.submission.id }
    })

    return this.getParticipantAssignmentDetail(userId, pageData.training.id, target.id)
  },

  async addParticipantComment(
    userId: string,
    trainingId: string,
    assignmentId: string,
    input: {
      scope: AssignmentCommentScope
      content: string
    }
  ): Promise<ParticipantAssignmentDetailDTO> {
    const cleanContent = String(input.content ?? '').trim()
    if (!cleanContent) {
      throw new AssignmentServiceError('Komentar tidak boleh kosong.', 400)
    }

    const detail = await this.getParticipantAssignmentDetail(userId, trainingId, assignmentId)
    const scope =
      input.scope === AssignmentCommentScope.PRIVATE
        ? AssignmentCommentScope.PRIVATE
        : AssignmentCommentScope.CLASS

    await prisma.trainingAssignmentComment.create({
      data: {
        assignmentId: detail.assignment.id,
        participantId: scope === AssignmentCommentScope.PRIVATE ? detail.participant.participantId : null,
        authorUserId: userId,
        scope,
        content: cleanContent,
        isReturnNote: false
      }
    })

    const [participantUser, instructors] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } }),
      prisma.trainingInstructor.findMany({
        where: { trainingId: detail.training.id },
        select: { trainerProfile: { select: { userId: true } } }
      })
    ])

    const trainerIds = instructors
      .map(i => i.trainerProfile?.userId)
      .filter((id): id is string => Boolean(id && id !== userId))

    if (trainerIds.length > 0) {
      try {
        await NotificationService.create({
          scope: 'USERS',
          userIds: trainerIds,
          category: 'TRAINING_TASK_COMMENT',
          title:
            scope === AssignmentCommentScope.PRIVATE
              ? `Komentar Pribadi Tugas: ${detail.assignment.title}`
              : `Komentar Kelas: ${detail.assignment.title}`,
          subtitle: `${participantUser?.fullName || 'Peserta'}: "${cleanContent.slice(0, 120)}"`,
          href: `/trainer/trainings/${detail.training.id}/tasks`,
          hrefByPanel: {
            trainer: `/trainer/trainings/${detail.training.id}/tasks`,
            admin: `/admin/trainings/${detail.training.id}?tab=tasks`
          },
          avatarIcon: 'tabler-message-circle',
          avatarColor: scope === AssignmentCommentScope.PRIVATE ? 'warning' : 'info'
        })
      } catch (err) {
        console.error('[PARTICIPANT_COMMENT_NOTIFY_ERROR]:', err)
      }
    }

    return this.getParticipantAssignmentDetail(userId, detail.training.id, detail.assignment.id)
  },

  async getManagementAssignmentComments(
    userId: string,
    trainingId: string,
    assignmentId: string,
    participantId?: string | null
  ) {
    const access = await resolveManagementAccess(userId, trainingId)
    const assignment = await prisma.trainingAssignment.findFirst({
      where: { id: assignmentId, trainingId: access.training.id },
      select: { id: true, title: true }
    })

    if (!assignment) {
      throw new AssignmentServiceError('Tugas tidak ditemukan.', 404)
    }

    const [classComments, privateComments] = await Promise.all([
      fetchAssignmentComments({
        trainingId: access.training.id,
        assignmentId: assignment.id,
        scope: AssignmentCommentScope.CLASS
      }),
      participantId
        ? fetchAssignmentComments({
            trainingId: access.training.id,
            assignmentId: assignment.id,
            scope: AssignmentCommentScope.PRIVATE,
            participantId
          })
        : Promise.resolve([])
    ])

    return {
      assignmentId: assignment.id,
      assignmentTitle: assignment.title,
      classComments,
      privateComments
    }
  },

  async addManagementComment(
    userId: string,
    trainingId: string,
    assignmentId: string,
    input: {
      scope: AssignmentCommentScope
      participantId?: string | null
      content: string
    }
  ) {
    const access = await resolveManagementAccess(userId, trainingId)
    if (!access.canManage) {
      throw new AssignmentServiceError(
        'Pegawai hanya memiliki akses lihat (read-only) untuk diskusi tugas.',
        403
      )
    }

    const cleanContent = String(input.content ?? '').trim()
    if (!cleanContent) {
      throw new AssignmentServiceError('Komentar tidak boleh kosong.', 400)
    }

    const assignment = await prisma.trainingAssignment.findFirst({
      where: { id: assignmentId, trainingId: access.training.id },
      select: { id: true, title: true }
    })

    if (!assignment) {
      throw new AssignmentServiceError('Tugas tidak ditemukan.', 404)
    }

    const scope =
      input.scope === AssignmentCommentScope.PRIVATE
        ? AssignmentCommentScope.PRIVATE
        : AssignmentCommentScope.CLASS

    let targetParticipantUserId: string | null = null
    if (scope === AssignmentCommentScope.PRIVATE) {
      if (!input.participantId) {
        throw new AssignmentServiceError('Peserta wajib dipilih untuk komentar pribadi.', 400)
      }

      const part = await prisma.trainingParticipant.findFirst({
        where: { id: input.participantId, trainingId: access.training.id },
        select: { id: true, userId: true }
      })
      if (!part) {
        throw new AssignmentServiceError('Peserta pelatihan tidak ditemukan.', 404)
      }
      targetParticipantUserId = part.userId
    }

    await prisma.trainingAssignmentComment.create({
      data: {
        assignmentId: assignment.id,
        participantId: scope === AssignmentCommentScope.PRIVATE ? input.participantId : null,
        authorUserId: access.actor.id,
        scope,
        content: cleanContent,
        isReturnNote: false
      }
    })

    const deepLink = `/participant/trainings/${access.training.id}/learning/tasks/${assignment.id}`

    try {
      if (scope === AssignmentCommentScope.PRIVATE && targetParticipantUserId) {
        await NotificationService.create({
          scope: 'USER',
          userId: targetParticipantUserId,
          category: 'TRAINING_TASK_COMMENT',
          title: `Balasan Pribadi Pelatih: ${assignment.title}`,
          subtitle: `${access.actor.fullName}: "${cleanContent.slice(0, 120)}"`,
          href: deepLink,
          hrefByPanel: { participant: deepLink },
          avatarIcon: 'tabler-message-circle',
          avatarColor: 'warning'
        })
      } else if (scope === AssignmentCommentScope.CLASS) {
        const userIds = await resolveTrainingRecipientUserIds(access.training.id, access.actor.id)
        if (userIds.length > 0) {
          await NotificationService.create({
            scope: 'USERS',
            userIds,
            category: 'TRAINING_TASK_COMMENT',
            title: `Komentar Pelatih di Tugas: ${assignment.title}`,
            subtitle: `${access.actor.fullName}: "${cleanContent.slice(0, 120)}"`,
            href: deepLink,
            hrefByPanel: { participant: deepLink },
            avatarIcon: 'tabler-messages',
            avatarColor: 'info'
          })
        }
      }
    } catch (err) {
      console.error('[MANAGEMENT_COMMENT_NOTIFY_ERROR]:', err)
    }

    return this.getManagementAssignmentComments(
      userId,
      access.training.id,
      assignment.id,
      input.participantId ?? null
    )
  }
}
