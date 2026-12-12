import {
  type QuizQuestionModePolicy,
  AssessmentStatus,
  ParticipantAttendanceStatus,
  QuizArenaStatus,
  QuizAttemptStatus,
  QuizCategory,
  QuizQuestionOrder,
  QuizQuestionScope,
  QuizQuestionType,
  RegistrationStatus,
  TrainingHistoryAction,
  type Prisma,
  type QuizLanguage
} from '@/generated/prisma/client'
import { prisma } from '@/libs/prisma'
import { NotificationService } from '@/services/notification.service'
import type {
  CloneTemplateInput,
  QuizArenaCreateInput,
  QuizArenaUpdateInput,
  QuizTemplateInput,
  ReviewQuizAnswerInput,
  SubmitQuizAttemptInput
} from '@/validations/quiz.validation'

export class QuizArenaServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message)
    this.name = 'QuizArenaServiceError'
  }
}

export type QuizActorRole = 'ADMIN' | 'STAFF' | 'TRAINER' | 'PARTICIPANT'

export type MultipleChoiceOption = {
  id: string
  text: string
  isCorrect: boolean
  color?: string
}

export type EssayRubricKeyword = {
  id: string
  phrase: string
  weightPoints: number
  matchMode?: 'CONTAINS' | 'EXACT'
}

export type EssayRubricPayload = {
  keywords: EssayRubricKeyword[]
  sampleAnswer?: string | null
  minWords?: number
  manualReviewThreshold?: number
}

export type WordBlankPayload = {
  pattern: string
  answer: string
  acceptedVariants?: string[]
}

export type CardFlipPayload = {
  frontText: string
  backText: string
  flipHint?: string | null
}

export type GarticConceptPayload = {
  targetWord: string
  acceptedVariants?: string[]
  categoryHint?: string | null
  drawDurationSec?: number
}

export type QuizQuestionTemplateDTO = {
  id: string
  scope: QuizQuestionScope
  trainingId: string | null
  trainingCode: string | null
  trainingTitle: string | null
  type: QuizQuestionType
  language: QuizLanguage
  title: string | null
  prompt: string
  clue: string | null
  optionsJson: unknown
  rubricJson: unknown
  points: number
  timerSeconds: number | null
  tags: string[]
  sourceTemplateId: string | null
  sourceTemplateTitle: string | null
  usageCount: number
  createdByName: string | null
  createdAt: string
  updatedAt: string
}

export type QuizItemAdminDTO = {
  id: string
  quizArenaId: string
  questionTemplateId: string
  orderIndex: number
  points: number
  timerSeconds: number | null
  template: QuizQuestionTemplateDTO
}

export type QuizArenaAdminDTO = {
  id: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  title: string
  description: string | null
  category: QuizCategory
  status: QuizArenaStatus
  language: QuizLanguage
  questionModePolicy: QuizQuestionModePolicy
  consistentType: QuizQuestionType | null
  questionOrder: QuizQuestionOrder
  streakBonusEnabled: boolean
  allowRetry: boolean
  passingScore: number
  maxAttempts: number | null
  activeGarticDataUrl: string | null
  activeGarticPromptId: string | null
  activeGarticDrawerId: string | null
  activeGarticUpdatedAt: string | null
  itemsCount: number
  attemptsCount: number
  needsReviewCount: number
  createdByName: string | null
  createdAt: string
  updatedAt: string
  items: QuizItemAdminDTO[]
}

export type QuizAnswerReviewDTO = {
  id: string
  quizItemId: string
  questionTitle: string | null
  questionPrompt: string
  questionType: QuizQuestionType
  language: QuizLanguage
  maxPoints: number
  answerJson: Record<string, unknown> | null
  isCorrect: boolean | null
  matchedKeywords: Array<{ phrase: string; weightPoints: number }>
  autoScore: number
  manualScore: number | null
  finalScore: number
  needsReview: boolean
  reviewerNote: string | null
  answeredAt: string
}

export type QuizAttemptAdminDTO = {
  id: string
  quizArenaId: string
  quizTitle: string
  quizCategory: QuizCategory
  userId: string
  userFullName: string
  userEmail: string | null
  avatarUrl: string | null
  participantCode: string | null
  status: QuizAttemptStatus
  autoScore: number
  manualScore: number | null
  finalScore: number
  maxPossibleScore: number
  percentageScore: number
  xpEarned: number
  maxStreak: number
  durationSeconds: number
  needsReview: boolean
  reviewedByName: string | null
  reviewedAt: string | null
  startedAt: string
  submittedAt: string | null
  answers: QuizAnswerReviewDTO[]
}

export type QuizLeaderboardEntryDTO = {
  rank: number
  userId: string
  fullName: string
  avatarUrl: string | null
  trainingCode?: string | null
  trainingTitle?: string | null
  bestPercentage: number
  bestScore: number
  totalXp: number
  maxStreak: number
  fastestDurationSec: number | null
}

export type ParticipantQuizItemDTO = {
  id: string
  orderIndex: number
  type: QuizQuestionType
  language: QuizLanguage
  title: string | null
  prompt: string
  clue: string | null
  points: number
  timerSeconds: number | null
  // Sanitized payload (no correct answer leaked before submission for MC / WORD_BLANK)
  choices?: Array<{ id: string; text: string; color?: string }>
  wordBlank?: { pattern: string; lengthHint: number }
  cardFlip?: { frontText: string; backText: string; flipHint?: string | null }
  gartic?: { categoryHint?: string | null; drawDurationSec: number; letterHint: string }
  // Filled when drawer / management preview or after submission
  reveal?: {
    correctOptionIds?: string[]
    wordAnswer?: string
    sampleAnswer?: string | null
    garticTargetWord?: string
  }
}

export type ParticipantQuizArenaSummaryDTO = {
  id: string
  trainingId: string
  trainingCode: string
  trainingTitle: string
  title: string
  description: string | null
  category: QuizCategory
  status: QuizArenaStatus
  language: QuizLanguage
  questionModePolicy: QuizQuestionModePolicy
  consistentType: QuizQuestionType | null
  questionOrder: QuizQuestionOrder
  streakBonusEnabled: boolean
  allowRetry: boolean
  passingScore: number
  maxAttempts: number | null
  itemsCount: number
  questionTypes: QuizQuestionType[]
  myAttemptsCount: number
  myBestPercentage: number | null
  myTotalXp: number
  myLatestStatus: QuizAttemptStatus | null
  hasGartic: boolean
}

export type ParticipantQuizAttemptResultDTO = {
  id: string
  status: QuizAttemptStatus
  autoScore: number
  manualScore: number | null
  finalScore: number
  maxPossibleScore: number
  percentageScore: number
  xpEarned: number
  maxStreak: number
  durationSeconds: number
  needsReview: boolean
  submittedAt: string | null
  answers: Array<{
    id: string
    quizItemId: string
    questionType: QuizQuestionType
    prompt: string
    maxPoints: number
    isCorrect: boolean | null
    matchedKeywords: Array<{ phrase: string; weightPoints: number }>
    autoScore: number
    manualScore: number | null
    finalScore: number
    needsReview: boolean
    reviewerNote: string | null
    answerJson: Record<string, unknown> | null
    correctInfo?: {
      correctOptionIds?: string[]
      wordAnswer?: string
      sampleAnswer?: string | null
      garticTargetWord?: string
    }
  }>
}

export type ParticipantQuizDetailDTO = {
  arena: ParticipantQuizArenaSummaryDTO & {
    activeGarticDataUrl: string | null
    activeGarticPromptId: string | null
    activeGarticDrawerId: string | null
    activeGarticUpdatedAt: string | null
  }
  canDrawInGartic: boolean
  items: ParticipantQuizItemDTO[]
  myAttempts: ParticipantQuizAttemptResultDTO[]
  leaderboard: QuizLeaderboardEntryDTO[]
}

function toNum(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function toNumOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function normalizeTextForMatch(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildGarticLetterHint(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(part =>
      part
        .split('')
        .map((ch, idx) => (idx === 0 ? ch : '_'))
        .join(' ')
    )
    .join('   ')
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

async function resolveActor(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      fullName: true,
      email: true,
      isPrimaryAdmin: true,
      roles: {
        where: { role: { isActive: true } },
        select: { role: { select: { name: true, panel: true } } }
      },
      trainerProfile: { select: { id: true } }
    }
  })

  if (!user) {
    throw new QuizArenaServiceError('Pengguna tidak ditemukan atau sesi tidak aktif.', 401)
  }

  const roleNames = new Set(user.roles.map(r => r.role.name.trim().toUpperCase()))
  const isAdmin =
    Boolean(user.isPrimaryAdmin) ||
    roleNames.has('ADMIN') ||
    roleNames.has('SUPER_ADMIN') ||
    roleNames.has('SUPERADMIN')
  const isStaff = roleNames.has('STAFF') || roleNames.has('PEGAWAI') || roleNames.has('EMPLOYEE')
  const isTrainer = roleNames.has('TRAINER') || roleNames.has('PELATIH') || roleNames.has('INSTRUCTOR')

  const actorRole: QuizActorRole = isAdmin ? 'ADMIN' : isStaff ? 'STAFF' : isTrainer ? 'TRAINER' : 'PARTICIPANT'

  return {
    user,
    actorRole,
    canManageQuiz: isAdmin || isStaff, // Pegawai & Admin memiliki akses penuh
    isTrainer,
    trainerProfileId: user.trainerProfile?.id ?? null
  }
}

async function assertTrainingExists(trainingKey: string) {
  const clean = trainingKey.trim()
  const training = await prisma.training.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: clean }, { slug: clean }, { code: clean }]
    },
    select: {
      id: true,
      code: true,
      title: true,
      passingScore: true,
      instructors: {
        select: { trainerProfile: { select: { userId: true } } }
      }
    }
  })

  if (!training) {
    throw new QuizArenaServiceError('Pelatihan tidak ditemukan.', 404)
  }

  return training
}

async function resolveParticipantTrainingAccess(userId: string, trainingKey: string) {
  const actor = await resolveActor(userId)
  const training = await assertTrainingExists(trainingKey)

  if (actor.canManageQuiz) {
    return { actor, training, participantId: null as string | null, isInstructor: true }
  }

  const isAssignedTrainer = training.instructors.some(i => i.trainerProfile.userId === userId)
  if (actor.isTrainer && isAssignedTrainer) {
    return { actor, training, participantId: null as string | null, isInstructor: true }
  }

  const [participant, registration] = await Promise.all([
    prisma.trainingParticipant.findUnique({
      where: { trainingId_userId: { trainingId: training.id, userId } },
      select: { id: true, attendanceStatus: true }
    }),
    prisma.trainingRegistration.findUnique({
      where: { trainingId_userId: { trainingId: training.id, userId } },
      select: { registrationStatus: true }
    })
  ])

  const isRejectedOrCancelled =
    registration?.registrationStatus === RegistrationStatus.REJECTED ||
    registration?.registrationStatus === RegistrationStatus.CANCELLED ||
    participant?.attendanceStatus === ParticipantAttendanceStatus.CANCELLED

  const isAllowed =
    Boolean(participant) &&
    !isRejectedOrCancelled &&
    (!registration || registration.registrationStatus === RegistrationStatus.APPROVED)

  if (!participant || !isAllowed) {
    throw new QuizArenaServiceError('Kamu belum terdaftar sebagai peserta aktif pada pelatihan ini.', 403)
  }

  return {
    actor,
    training,
    participantId: participant.id,
    isInstructor: false
  }
}

function mapTemplateToDTO(t: {
  id: string
  scope: QuizQuestionScope
  trainingId: string | null
  training?: { code: string; title: string } | null
  type: QuizQuestionType
  language: QuizLanguage
  title: string | null
  prompt: string
  clue: string | null
  optionsJson: unknown
  rubricJson: unknown
  points: number
  timerSeconds: number | null
  tags: unknown
  sourceTemplateId: string | null
  sourceTemplate?: { title: string | null; prompt: string } | null
  _count?: { quizItems: number }
  createdBy?: { fullName: string } | null
  createdAt: Date
  updatedAt: Date
}): QuizQuestionTemplateDTO {
  return {
    id: t.id,
    scope: t.scope,
    trainingId: t.trainingId,
    trainingCode: t.training?.code ?? null,
    trainingTitle: t.training?.title ?? null,
    type: t.type,
    language: t.language,
    title: t.title,
    prompt: t.prompt,
    clue: t.clue,
    optionsJson: t.optionsJson,
    rubricJson: t.rubricJson,
    points: t.points,
    timerSeconds: t.timerSeconds,
    tags: Array.isArray(t.tags) ? t.tags.map(String) : [],
    sourceTemplateId: t.sourceTemplateId,
    sourceTemplateTitle:
      t.sourceTemplate?.title ?? (t.sourceTemplate?.prompt ? t.sourceTemplate.prompt.slice(0, 60) : null),
    usageCount: t._count?.quizItems ?? 0,
    createdByName: t.createdBy?.fullName ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString()
  }
}

/**
 * Menghitung skor item untuk seluruh 5 mode soal (Kahoot PG, Essay Auto-Score,
 * Tebak Kata `co_n___`, Card Flip, dan Arena Gartic Konsep).
 */
export function evaluateQuizItemScore(params: {
  type: QuizQuestionType
  maxPoints: number
  timerSeconds: number | null
  optionsJson: unknown
  rubricJson: unknown
  answer: {
    selectedOptionId?: string | null
    essayText?: string | null
    wordGuess?: string | null
    cardMastered?: boolean | null
    cardsFlippedCount?: number | null
    garticGuess?: string | null
    elapsedSeconds?: number | null
  }
  currentStreak: number
  streakBonusEnabled: boolean
}) {
  const { type, maxPoints, timerSeconds, optionsJson, rubricJson, answer, currentStreak, streakBonusEnabled } = params

  if (type === QuizQuestionType.MULTIPLE_CHOICE) {
    const opts = ((optionsJson as { choices?: MultipleChoiceOption[] } | null)?.choices ?? []) as MultipleChoiceOption[]
    const selected = answer.selectedOptionId?.trim() || ''
    const matched = opts.find(o => o.id === selected)
    const isCorrect = Boolean(matched?.isCorrect)

    if (!isCorrect) {
      return {
        isCorrect: false,
        autoScore: 0,
        xpBonus: 0,
        matchedKeywords: [] as Array<{ phrase: string; weightPoints: number }>,
        needsReview: false,
        nextStreak: 0
      }
    }

    const nextStreak = currentStreak + 1
    let speedBonusXp = 0
    if (timerSeconds && answer.elapsedSeconds !== null && answer.elapsedSeconds !== undefined) {
      const ratio = Math.max(0, Math.min(1, 1 - answer.elapsedSeconds / timerSeconds))
      speedBonusXp = Math.round(maxPoints * 0.25 * ratio)
    }

    const streakXp =
      streakBonusEnabled && nextStreak >= 2
        ? Math.min(Math.round(maxPoints * 0.3), (nextStreak - 1) * Math.round(maxPoints * 0.1))
        : 0

    return {
      isCorrect: true,
      autoScore: maxPoints,
      xpBonus: maxPoints + speedBonusXp + streakXp,
      matchedKeywords: [],
      needsReview: false,
      nextStreak
    }
  }

  if (type === QuizQuestionType.ESSAY) {
    const rubric = (rubricJson as EssayRubricPayload | null) ?? { keywords: [] }
    const keywords = Array.isArray(rubric.keywords) ? rubric.keywords : []
    const essayText = answer.essayText?.trim() || ''

    if (!essayText) {
      return {
        isCorrect: false,
        autoScore: 0,
        xpBonus: 0,
        matchedKeywords: [] as Array<{ phrase: string; weightPoints: number }>,
        needsReview: false,
        nextStreak: 0
      }
    }

    const normalizedAnswer = normalizeTextForMatch(essayText)
    const matchedKeywords: Array<{ phrase: string; weightPoints: number }> = []
    let rawMatchedWeight = 0
    let totalRubricWeight = 0

    for (const kw of keywords) {
      const normPhrase = normalizeTextForMatch(kw.phrase)
      const weight = Math.max(0, Number(kw.weightPoints) || 0)
      totalRubricWeight += weight
      if (!normPhrase) continue

      const isHit =
        kw.matchMode === 'EXACT'
          ? new RegExp(`(?:^|\\s)${escapeRegExp(normPhrase)}(?:$|\\s)`, 'i').test(normalizedAnswer)
          : normalizedAnswer.includes(normPhrase)

      if (isHit) {
        matchedKeywords.push({ phrase: kw.phrase, weightPoints: weight })
        rawMatchedWeight += weight
      }
    }

    // Skala skor terhadap maxPoints soal berdasarkan total bobot rubrik
    const scaledScore =
      totalRubricWeight > 0
        ? Math.min(maxPoints, Number(((rawMatchedWeight / totalRubricWeight) * maxPoints).toFixed(2)))
        : 0

    const thresholdPct = rubric.manualReviewThreshold ?? 65
    const achievedPct = maxPoints > 0 ? (scaledScore / maxPoints) * 100 : 0
    // Tandai review manual jika jawaban dikirim namun di bawah threshold atau belum menyentuh kata kunci
    const needsReview = achievedPct < thresholdPct || matchedKeywords.length === 0
    const nextStreak = achievedPct >= 70 ? currentStreak + 1 : 0

    return {
      isCorrect: achievedPct >= 60,
      autoScore: scaledScore,
      xpBonus: Math.round(scaledScore),
      matchedKeywords,
      needsReview,
      nextStreak
    }
  }

  if (type === QuizQuestionType.WORD_BLANK) {
    const payload = (optionsJson as WordBlankPayload | null) ?? { pattern: '', answer: '' }
    const guess = normalizeTextForMatch(answer.wordGuess || '')
    const candidates = [payload.answer, ...(payload.acceptedVariants ?? [])].map(normalizeTextForMatch).filter(Boolean)

    const isCorrect = Boolean(guess && candidates.includes(guess))
    const nextStreak = isCorrect ? currentStreak + 1 : 0
    const streakXp = isCorrect && streakBonusEnabled && nextStreak >= 2 ? Math.min(30, (nextStreak - 1) * 10) : 0

    return {
      isCorrect,
      autoScore: isCorrect ? maxPoints : 0,
      xpBonus: isCorrect ? maxPoints + streakXp : 0,
      matchedKeywords: [],
      needsReview: false,
      nextStreak
    }
  }

  if (type === QuizQuestionType.CARD_FLIP) {
    const mastered = Boolean(answer.cardMastered)
    const flipped = Math.max(0, Number(answer.cardsFlippedCount ?? 0))
    const autoScore = mastered ? maxPoints : flipped > 0 ? Number((maxPoints * 0.6).toFixed(2)) : 0
    const nextStreak = mastered ? currentStreak + 1 : currentStreak

    return {
      isCorrect: mastered || flipped > 0,
      autoScore,
      xpBonus: Math.round(autoScore),
      matchedKeywords: [],
      needsReview: false,
      nextStreak
    }
  }

  // GARTIC_CONCEPT
  const gartic = (optionsJson as GarticConceptPayload | null) ?? { targetWord: '' }
  const guess = normalizeTextForMatch(answer.garticGuess || '')
  const validAnswers = [gartic.targetWord, ...(gartic.acceptedVariants ?? [])]
    .map(normalizeTextForMatch)
    .filter(Boolean)
  const isCorrect = Boolean(guess && validAnswers.includes(guess))
  const nextStreak = isCorrect ? currentStreak + 1 : 0

  return {
    isCorrect,
    autoScore: isCorrect ? maxPoints : 0,
    xpBonus: isCorrect ? maxPoints + 25 : 0,
    matchedKeywords: [],
    needsReview: false,
    nextStreak
  }
}

export const QuizArenaService = {
  /**
   * Sinkronkan skor kuis kategori EVALUATION ke TrainingAssessment.examScore peserta.
   */
  async syncEvaluationToAssessment(trainingId: string, participantId: string | null, actorUserId?: string) {
    if (!participantId) return

    const [training, evalArenas, assessment] = await Promise.all([
      prisma.training.findUnique({
        where: { id: trainingId },
        select: { id: true, passingScore: true }
      }),
      prisma.quizArena.findMany({
        where: { trainingId, category: QuizCategory.EVALUATION, deletedAt: null },
        select: {
          id: true,
          attempts: {
            where: {
              participantId,
              status: { in: [QuizAttemptStatus.SUBMITTED, QuizAttemptStatus.REVIEWED] }
            },
            orderBy: [{ percentageScore: 'desc' }, { submittedAt: 'desc' }],
            take: 1,
            select: { percentageScore: true }
          }
        }
      }),
      prisma.trainingAssessment.findUnique({
        where: { trainingId_participantId: { trainingId, participantId } }
      })
    ])

    if (!training) return

    const completedPercentages = evalArenas
      .map(a => a.attempts[0]?.percentageScore)
      .filter((v): v is NonNullable<typeof v> => v !== null && v !== undefined)
      .map(v => Number(v))

    if (completedPercentages.length === 0) return

    const avgExamScore = Number(
      (completedPercentages.reduce((sum, score) => sum + score, 0) / completedPercentages.length).toFixed(2)
    )

    const effectiveTaskScore =
      toNumOrNull(assessment?.manualTaskScore) ??
      toNumOrNull(assessment?.autoTaskScore) ??
      toNumOrNull(assessment?.taskScore)
    const practiceScore = toNumOrNull(assessment?.practiceScore)

    const computedFinal =
      effectiveTaskScore === null && practiceScore === null
        ? avgExamScore
        : Number(((effectiveTaskScore ?? 0) * 0.3 + avgExamScore * 0.3 + (practiceScore ?? 0) * 0.4).toFixed(2))

    const finalScore =
      assessment?.finalScoreSource === 'MANUAL' && assessment.manualFinalScore !== null
        ? Number(assessment.manualFinalScore)
        : computedFinal

    const { isPassed, gradeLabel } = computeGradeLabel(finalScore, training.passingScore)

    if (assessment) {
      await prisma.trainingAssessment.update({
        where: { id: assessment.id },
        data: {
          examScore: avgExamScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: isPassed ? AssessmentStatus.PASSED : AssessmentStatus.SUBMITTED
        }
      })
    } else {
      await prisma.trainingAssessment.create({
        data: {
          trainingId,
          participantId,
          examScore: avgExamScore,
          finalScore,
          gradeLabel,
          isPassed,
          status: isPassed ? AssessmentStatus.PASSED : AssessmentStatus.SUBMITTED,
          gradedById: actorUserId ?? null,
          gradedAt: new Date()
        }
      })
    }
  },

  async listQuestionTemplates(
    userId: string,
    filters?: {
      scope?: QuizQuestionScope | 'ALL'
      trainingId?: string
      type?: QuizQuestionType | 'ALL'
      language?: QuizLanguage | 'ALL'
      search?: string
    }
  ): Promise<QuizQuestionTemplateDTO[]> {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz && !actor.isTrainer) {
      throw new QuizArenaServiceError(
        'Hanya Pegawai, Admin, atau Pelatih yang dapat mengakses bank template soal.',
        403
      )
    }

    const where: Prisma.QuizQuestionTemplateWhereInput = {
      deletedAt: null
    }

    if (filters?.scope && filters.scope !== 'ALL') {
      where.scope = filters.scope
    }
    if (filters?.trainingId) {
      if (filters.scope === 'GLOBAL') {
        where.scope = QuizQuestionScope.GLOBAL
      } else if (filters.scope === 'TRAINING_SCOPED') {
        where.trainingId = filters.trainingId
      } else {
        where.OR = [{ scope: QuizQuestionScope.GLOBAL }, { trainingId: filters.trainingId }]
      }
    }
    if (filters?.type && filters.type !== 'ALL') {
      where.type = filters.type
    }
    if (filters?.language && filters.language !== 'ALL') {
      where.language = filters.language
    }

    const templates = await prisma.quizQuestionTemplate.findMany({
      where,
      orderBy: [{ scope: 'asc' }, { updatedAt: 'desc' }],
      include: {
        training: { select: { code: true, title: true } },
        sourceTemplate: { select: { title: true, prompt: true } },
        createdBy: { select: { fullName: true } },
        _count: { select: { quizItems: true } }
      }
    })

    const q = filters?.search?.trim().toLowerCase() || ''
    const filtered = q
      ? templates.filter(t =>
          [t.title ?? '', t.prompt, t.clue ?? '', t.training?.title ?? '', t.training?.code ?? '']
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : templates

    return filtered.map(mapTemplateToDTO)
  },

  async createQuestionTemplate(userId: string, input: QuizTemplateInput) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat membuat template soal.', 403)
    }

    let trainingId: string | null = null
    if (input.scope === 'TRAINING_SCOPED' && input.trainingId) {
      const training = await assertTrainingExists(input.trainingId)
      trainingId = training.id
    }

    const created = await prisma.quizQuestionTemplate.create({
      data: {
        scope: input.scope,
        trainingId,
        type: input.type,
        language: input.language,
        title: input.title?.trim() || null,
        prompt: input.prompt.trim(),
        clue: input.clue?.trim() || null,
        optionsJson: (input.optionsJson ?? null) as Prisma.InputJsonValue,
        rubricJson: (input.rubricJson ?? null) as Prisma.InputJsonValue,
        points: input.points,
        timerSeconds: input.timerSeconds ?? null,
        tags: (input.tags ?? []) as Prisma.InputJsonValue,
        createdById: actor.user.id,
        updatedById: actor.user.id
      },
      include: {
        training: { select: { code: true, title: true } },
        sourceTemplate: { select: { title: true, prompt: true } },
        createdBy: { select: { fullName: true } },
        _count: { select: { quizItems: true } }
      }
    })

    return mapTemplateToDTO(created)
  },

  async updateQuestionTemplate(userId: string, templateId: string, input: QuizTemplateInput) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat mengubah template soal.', 403)
    }

    const existing = await prisma.quizQuestionTemplate.findFirst({
      where: { id: templateId, deletedAt: null }
    })
    if (!existing) {
      throw new QuizArenaServiceError('Template soal tidak ditemukan.', 404)
    }

    let nextTrainingId = existing.trainingId
    if (input.scope === 'GLOBAL') {
      nextTrainingId = null
    } else if (input.trainingId) {
      const tr = await assertTrainingExists(input.trainingId)
      nextTrainingId = tr.id
    }

    const updated = await prisma.quizQuestionTemplate.update({
      where: { id: existing.id },
      data: {
        scope: input.scope,
        trainingId: nextTrainingId,
        type: input.type,
        language: input.language,
        title: input.title?.trim() || null,
        prompt: input.prompt.trim(),
        clue: input.clue?.trim() || null,
        optionsJson: (input.optionsJson ?? null) as Prisma.InputJsonValue,
        rubricJson: (input.rubricJson ?? null) as Prisma.InputJsonValue,
        points: input.points,
        timerSeconds: input.timerSeconds ?? null,
        tags: (input.tags ?? []) as Prisma.InputJsonValue,
        updatedById: actor.user.id
      },
      include: {
        training: { select: { code: true, title: true } },
        sourceTemplate: { select: { title: true, prompt: true } },
        createdBy: { select: { fullName: true } },
        _count: { select: { quizItems: true } }
      }
    })

    return mapTemplateToDTO(updated)
  },

  async deleteQuestionTemplate(userId: string, templateId: string) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat menghapus template soal.', 403)
    }

    const existing = await prisma.quizQuestionTemplate.findFirst({
      where: { id: templateId, deletedAt: null }
    })
    if (!existing) {
      throw new QuizArenaServiceError('Template soal tidak ditemukan.', 404)
    }

    await prisma.quizQuestionTemplate.update({
      where: { id: existing.id },
      data: {
        deletedAt: new Date(),
        updatedById: actor.user.id
      }
    })

    return { id: existing.id }
  },

  /**
   * Clone snapshot dari template GLOBAL atau template pelatihan lain ke TRAINING_SCOPED,
   * sehingga edit di pelatihan TIDAK merusak template global aslinya.
   */
  async cloneTemplateToTraining(userId: string, input: CloneTemplateInput) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat menyalin (clone) template soal.', 403)
    }

    const [source, targetTraining] = await Promise.all([
      prisma.quizQuestionTemplate.findFirst({
        where: { id: input.templateId, deletedAt: null }
      }),
      assertTrainingExists(input.targetTrainingId)
    ])

    if (!source) {
      throw new QuizArenaServiceError('Template soal sumber tidak ditemukan.', 404)
    }

    const cloned = await prisma.quizQuestionTemplate.create({
      data: {
        scope: QuizQuestionScope.TRAINING_SCOPED,
        trainingId: targetTraining.id,
        type: source.type,
        language: source.language,
        title: source.title,
        prompt: source.prompt,
        clue: source.clue,
        optionsJson: (source.optionsJson ?? undefined) as Prisma.InputJsonValue | undefined,
        rubricJson: (source.rubricJson ?? undefined) as Prisma.InputJsonValue | undefined,
        points: source.points,
        timerSeconds: source.timerSeconds,
        tags: (source.tags ?? undefined) as Prisma.InputJsonValue | undefined,
        sourceTemplateId: source.id,
        createdById: actor.user.id,
        updatedById: actor.user.id
      },
      include: {
        training: { select: { code: true, title: true } },
        sourceTemplate: { select: { title: true, prompt: true } },
        createdBy: { select: { fullName: true } },
        _count: { select: { quizItems: true } }
      }
    })

    if (input.quizArenaId) {
      const arena = await prisma.quizArena.findFirst({
        where: { id: input.quizArenaId, trainingId: targetTraining.id, deletedAt: null },
        include: { items: { select: { orderIndex: true } } }
      })

      if (!arena) {
        throw new QuizArenaServiceError('Kuis / Arena tujuan tidak ditemukan pada pelatihan ini.', 404)
      }

      const nextIndex = arena.items.length > 0 ? Math.max(...arena.items.map(i => i.orderIndex)) + 1 : 0

      await prisma.quizItem.create({
        data: {
          quizArenaId: arena.id,
          questionTemplateId: cloned.id,
          orderIndex: nextIndex
        }
      })
    }

    return mapTemplateToDTO(cloned)
  },

  /**
   * Snapshot helper internal: jika admin/pegawai memilih template GLOBAL atau milik pelatihan lain
   * saat merakit QuizArena, otomatis clone dulu ke TRAINING_SCOPED agar template asli tetap utuh.
   */
  async ensureTrainingScopedTemplateIds(
    actorUserId: string,
    trainingId: string,
    templateIds: string[]
  ): Promise<string[]> {
    const uniqueIds = Array.from(new Set(templateIds.filter(Boolean)))
    if (uniqueIds.length === 0) return []

    const templates = await prisma.quizQuestionTemplate.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null }
    })
    const templateMap = new Map(templates.map(t => [t.id, t]))

    const resolvedIds: string[] = []

    for (const id of uniqueIds) {
      const tpl = templateMap.get(id)
      if (!tpl) continue

      if (tpl.scope === QuizQuestionScope.TRAINING_SCOPED && tpl.trainingId === trainingId) {
        resolvedIds.push(tpl.id)
      } else {
        const snapshot = await prisma.quizQuestionTemplate.create({
          data: {
            scope: QuizQuestionScope.TRAINING_SCOPED,
            trainingId,
            type: tpl.type,
            language: tpl.language,
            title: tpl.title,
            prompt: tpl.prompt,
            clue: tpl.clue,
            optionsJson: (tpl.optionsJson ?? undefined) as Prisma.InputJsonValue | undefined,
            rubricJson: (tpl.rubricJson ?? undefined) as Prisma.InputJsonValue | undefined,
            points: tpl.points,
            timerSeconds: tpl.timerSeconds,
            tags: (tpl.tags ?? undefined) as Prisma.InputJsonValue | undefined,
            sourceTemplateId: tpl.id,
            createdById: actorUserId,
            updatedById: actorUserId
          },
          select: { id: true }
        })
        resolvedIds.push(snapshot.id)
      }
    }

    return resolvedIds
  },

  async listAdminQuizWorkspace(userId: string, trainingId?: string) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz && !actor.isTrainer) {
      throw new QuizArenaServiceError(
        'Hanya Pegawai, Admin, atau Pelatih yang dapat mengakses manajemen Kuis & Arena.',
        403
      )
    }

    let resolvedTrainingId: string | undefined
    if (trainingId) {
      const tr = await assertTrainingExists(trainingId)
      resolvedTrainingId = tr.id
    }

    const [trainings, arenas, globalTemplates, scopedTemplates] = await Promise.all([
      prisma.training.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        select: { id: true, code: true, title: true, status: true }
      }),
      prisma.quizArena.findMany({
        where: {
          deletedAt: null,
          ...(resolvedTrainingId ? { trainingId: resolvedTrainingId } : {})
        },
        orderBy: { createdAt: 'desc' },
        include: {
          training: { select: { id: true, code: true, title: true } },
          createdBy: { select: { fullName: true } },
          items: {
            orderBy: { orderIndex: 'asc' },
            include: {
              questionTemplate: {
                include: {
                  training: { select: { code: true, title: true } },
                  sourceTemplate: { select: { title: true, prompt: true } },
                  createdBy: { select: { fullName: true } },
                  _count: { select: { quizItems: true } }
                }
              }
            }
          },
          attempts: {
            select: { id: true, needsReview: true }
          }
        }
      }),
      prisma.quizQuestionTemplate.findMany({
        where: { deletedAt: null, scope: QuizQuestionScope.GLOBAL },
        orderBy: { updatedAt: 'desc' },
        include: {
          training: { select: { code: true, title: true } },
          sourceTemplate: { select: { title: true, prompt: true } },
          createdBy: { select: { fullName: true } },
          _count: { select: { quizItems: true } }
        }
      }),
      prisma.quizQuestionTemplate.findMany({
        where: {
          deletedAt: null,
          scope: QuizQuestionScope.TRAINING_SCOPED,
          ...(resolvedTrainingId ? { trainingId: resolvedTrainingId } : {})
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          training: { select: { code: true, title: true } },
          sourceTemplate: { select: { title: true, prompt: true } },
          createdBy: { select: { fullName: true } },
          _count: { select: { quizItems: true } }
        }
      })
    ])

    const mappedArenas: QuizArenaAdminDTO[] = arenas.map(arena => ({
      id: arena.id,
      trainingId: arena.trainingId,
      trainingCode: arena.training.code,
      trainingTitle: arena.training.title,
      title: arena.title,
      description: arena.description,
      category: arena.category,
      status: arena.status,
      language: arena.language,
      questionModePolicy: arena.questionModePolicy,
      consistentType: arena.consistentType ?? null,
      questionOrder: arena.questionOrder,
      streakBonusEnabled: arena.streakBonusEnabled,
      allowRetry: arena.allowRetry,
      passingScore: arena.passingScore,
      maxAttempts: arena.maxAttempts,
      activeGarticDataUrl: arena.activeGarticDataUrl,
      activeGarticPromptId: arena.activeGarticPromptId,
      activeGarticDrawerId: arena.activeGarticDrawerId,
      activeGarticUpdatedAt: arena.activeGarticUpdatedAt ? arena.activeGarticUpdatedAt.toISOString() : null,
      itemsCount: arena.items.length,
      attemptsCount: arena.attempts.length,
      needsReviewCount: arena.attempts.filter(a => a.needsReview).length,
      createdByName: arena.createdBy?.fullName ?? null,
      createdAt: arena.createdAt.toISOString(),
      updatedAt: arena.updatedAt.toISOString(),
      items: arena.items.map(it => ({
        id: it.id,
        quizArenaId: it.quizArenaId,
        questionTemplateId: it.questionTemplateId,
        orderIndex: it.orderIndex,
        points: it.pointsOverride ?? it.questionTemplate.points,
        timerSeconds: it.timerOverride ?? it.questionTemplate.timerSeconds,
        template: mapTemplateToDTO(it.questionTemplate)
      }))
    }))

    return {
      permissions: {
        actorRole: actor.actorRole,
        canManageQuiz: actor.canManageQuiz
      },
      trainings,
      arenas: mappedArenas,
      globalTemplates: globalTemplates.map(mapTemplateToDTO),
      trainingTemplates: scopedTemplates.map(mapTemplateToDTO)
    }
  },

  async createQuizArena(userId: string, input: QuizArenaCreateInput) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat membuat kuis & arena.', 403)
    }

    const training = await assertTrainingExists(input.trainingId)
    let targetTemplateIds = input.templateIds ?? []

    if (input.questionModePolicy === 'CONSISTENT' && input.consistentType && targetTemplateIds.length > 0) {
      const matching = await prisma.quizQuestionTemplate.findMany({
        where: { id: { in: targetTemplateIds }, type: input.consistentType, deletedAt: null },
        select: { id: true }
      })
      targetTemplateIds = matching.map(m => m.id)
    }

    const scopedTemplateIds = await this.ensureTrainingScopedTemplateIds(actor.user.id, training.id, targetTemplateIds)

    const created = await prisma.quizArena.create({
      data: {
        trainingId: training.id,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        category: input.category,
        status: input.status,
        language: input.language,
        questionModePolicy: input.questionModePolicy,
        consistentType: input.questionModePolicy === 'CONSISTENT' ? (input.consistentType ?? null) : null,
        questionOrder: input.questionOrder,
        streakBonusEnabled: input.streakBonusEnabled,
        allowRetry: input.allowRetry,
        passingScore: input.passingScore,
        maxAttempts: input.maxAttempts ?? null,
        createdById: actor.user.id,
        updatedById: actor.user.id,
        items:
          scopedTemplateIds.length > 0
            ? {
                create: scopedTemplateIds.map((tplId, idx) => ({
                  questionTemplateId: tplId,
                  orderIndex: idx
                }))
              }
            : undefined
      }
    })

    if (created.status === QuizArenaStatus.OPEN) {
      const participants = await prisma.trainingParticipant.findMany({
        where: {
          trainingId: training.id,
          attendanceStatus: { not: ParticipantAttendanceStatus.CANCELLED }
        },
        select: { userId: true }
      })
      const userIds = participants.map(p => p.userId).filter(id => id !== actor.user.id)

      if (userIds.length > 0) {
        const deepLink = `/participant/trainings/${training.id}/learning/quizzes/${created.id}`
        try {
          await NotificationService.create({
            scope: 'USERS',
            userIds,
            category: 'TRAINING_QUIZ',
            title:
              created.category === QuizCategory.FUN_ARENA
                ? `Arena Interaktif Dibuka: ${created.title}`
                : `Kuis Evaluasi Dibuka: ${created.title}`,
            subtitle: `${training.title} • ${scopedTemplateIds.length} Soal siap dikerjakan`,
            href: deepLink,
            hrefByPanel: { participant: deepLink },
            avatarIcon: created.category === QuizCategory.FUN_ARENA ? 'tabler-palette' : 'tabler-device-gamepad-2',
            avatarColor: created.category === QuizCategory.FUN_ARENA ? 'warning' : 'primary'
          })
        } catch (err) {
          console.error('[QUIZ_CREATE_NOTIFY_ERROR]:', err)
        }
      }
    }

    return created
  },

  async updateQuizArena(userId: string, arenaId: string, input: QuizArenaUpdateInput) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat mengubah pengaturan kuis / arena.', 403)
    }

    const existing = await prisma.quizArena.findFirst({
      where: { id: arenaId, deletedAt: null }
    })
    if (!existing) {
      throw new QuizArenaServiceError('Kuis / Arena tidak ditemukan.', 404)
    }

    const nextPolicy = input.questionModePolicy ?? existing.questionModePolicy
    const nextConsistentType =
      nextPolicy === 'CONSISTENT'
        ? input.consistentType !== undefined
          ? input.consistentType
          : existing.consistentType
        : null

    if (input.orderedTemplateIds !== undefined) {
      let filteredIds = input.orderedTemplateIds
      if (nextPolicy === 'CONSISTENT' && nextConsistentType && filteredIds.length > 0) {
        const matched = await prisma.quizQuestionTemplate.findMany({
          where: { id: { in: filteredIds }, type: nextConsistentType, deletedAt: null },
          select: { id: true }
        })
        const matchedSet = new Set(matched.map(m => m.id))
        filteredIds = filteredIds.filter(id => matchedSet.has(id))
      }

      const scopedTemplateIds = await this.ensureTrainingScopedTemplateIds(
        actor.user.id,
        existing.trainingId,
        filteredIds
      )

      await prisma.$transaction(async tx => {
        await tx.quizItem.deleteMany({
          where: {
            quizArenaId: existing.id,
            questionTemplateId: { notIn: scopedTemplateIds }
          }
        })

        for (let idx = 0; idx < scopedTemplateIds.length; idx++) {
          const tplId = scopedTemplateIds[idx]
          await tx.quizItem.upsert({
            where: {
              quizArenaId_questionTemplateId: {
                quizArenaId: existing.id,
                questionTemplateId: tplId
              }
            },
            update: { orderIndex: idx },
            create: {
              quizArenaId: existing.id,
              questionTemplateId: tplId,
              orderIndex: idx
            }
          })
        }
      })
    }

    const updated = await prisma.quizArena.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.questionModePolicy !== undefined ? { questionModePolicy: input.questionModePolicy } : {}),
        ...(input.questionModePolicy === 'MIXED'
          ? { consistentType: null }
          : input.consistentType !== undefined
            ? { consistentType: input.consistentType }
            : {}),
        ...(input.questionOrder !== undefined ? { questionOrder: input.questionOrder } : {}),
        ...(input.streakBonusEnabled !== undefined ? { streakBonusEnabled: input.streakBonusEnabled } : {}),
        ...(input.allowRetry !== undefined ? { allowRetry: input.allowRetry } : {}),
        ...(input.passingScore !== undefined ? { passingScore: input.passingScore } : {}),
        ...(input.maxAttempts !== undefined ? { maxAttempts: input.maxAttempts } : {}),
        updatedById: actor.user.id
      }
    })

    return updated
  },

  async deleteQuizArena(userId: string, arenaId: string) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError('Hanya Pegawai atau Admin yang dapat menghapus kuis / arena.', 403)
    }

    const existing = await prisma.quizArena.findFirst({
      where: { id: arenaId, deletedAt: null }
    })
    if (!existing) {
      throw new QuizArenaServiceError('Kuis / Arena tidak ditemukan.', 404)
    }

    await prisma.quizArena.update({
      where: { id: existing.id },
      data: {
        deletedAt: new Date(),
        updatedById: actor.user.id
      }
    })

    return { id: existing.id }
  },

  async listArenaAttemptsForReview(userId: string, arenaId: string): Promise<QuizAttemptAdminDTO[]> {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz && !actor.isTrainer) {
      throw new QuizArenaServiceError('Tidak memiliki izin melihat daftar jawaban kuis.', 403)
    }

    const arena = await prisma.quizArena.findFirst({
      where: { id: arenaId, deletedAt: null },
      select: { id: true, title: true, category: true }
    })
    if (!arena) {
      throw new QuizArenaServiceError('Kuis / Arena tidak ditemukan.', 404)
    }

    const attempts = await prisma.quizAttempt.findMany({
      where: { quizArenaId: arena.id },
      orderBy: [{ needsReview: 'desc' }, { submittedAt: 'desc' }, { startedAt: 'desc' }],
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: { select: { avatarUrl: true } },
            participantProfile: { select: { participantCode: true } }
          }
        },
        reviewedBy: { select: { fullName: true } },
        answers: {
          include: {
            quizItem: {
              include: {
                questionTemplate: true
              }
            }
          },
          orderBy: { quizItem: { orderIndex: 'asc' } }
        }
      }
    })

    return attempts.map(att => ({
      id: att.id,
      quizArenaId: att.quizArenaId,
      quizTitle: arena.title,
      quizCategory: arena.category,
      userId: att.userId,
      userFullName: att.user.fullName,
      userEmail: att.user.email,
      avatarUrl: att.user.profile?.avatarUrl ?? null,
      participantCode: att.user.participantProfile?.participantCode ?? null,
      status: att.status,
      autoScore: toNum(att.autoScore),
      manualScore: toNumOrNull(att.manualScore),
      finalScore: toNum(att.finalScore),
      maxPossibleScore: att.maxPossibleScore,
      percentageScore: toNum(att.percentageScore),
      xpEarned: att.xpEarned,
      maxStreak: att.maxStreak,
      durationSeconds: att.durationSeconds,
      needsReview: att.needsReview,
      reviewedByName: att.reviewedBy?.fullName ?? null,
      reviewedAt: att.reviewedAt ? att.reviewedAt.toISOString() : null,
      startedAt: att.startedAt.toISOString(),
      submittedAt: att.submittedAt ? att.submittedAt.toISOString() : null,
      answers: att.answers.map(ans => ({
        id: ans.id,
        quizItemId: ans.quizItemId,
        questionTitle: ans.quizItem.questionTemplate.title,
        questionPrompt: ans.quizItem.questionTemplate.prompt,
        questionType: ans.quizItem.questionTemplate.type,
        language: ans.quizItem.questionTemplate.language,
        maxPoints: ans.quizItem.pointsOverride ?? ans.quizItem.questionTemplate.points,
        answerJson: (ans.answerJson as Record<string, unknown> | null) ?? null,
        isCorrect: ans.isCorrect,
        matchedKeywords: Array.isArray(ans.matchedKeywordsJson)
          ? (ans.matchedKeywordsJson as Array<{ phrase: string; weightPoints: number }>)
          : [],
        autoScore: toNum(ans.autoScore),
        manualScore: toNumOrNull(ans.manualScore),
        finalScore: toNum(ans.finalScore),
        needsReview: ans.needsReview,
        reviewerNote: ans.reviewerNote,
        answeredAt: ans.answeredAt.toISOString()
      }))
    }))
  },

  /**
   * Review manual / override skor jawaban Essay atau item lain oleh Pegawai/Admin.
   */
  async reviewQuizAnswer(userId: string, attemptId: string, answerId: string, input: ReviewQuizAnswerInput) {
    const actor = await resolveActor(userId)
    if (!actor.canManageQuiz) {
      throw new QuizArenaServiceError(
        'Hanya Pegawai atau Admin yang dapat mereview / mengubah nilai jawaban kuis.',
        403
      )
    }

    const answer = await prisma.quizAnswer.findFirst({
      where: { id: answerId, attemptId },
      include: {
        attempt: {
          include: { quizArena: true }
        },
        quizItem: {
          include: { questionTemplate: true }
        }
      }
    })

    if (!answer) {
      throw new QuizArenaServiceError('Jawaban kuis tidak ditemukan.', 404)
    }

    const maxItemPoints = answer.quizItem.pointsOverride ?? answer.quizItem.questionTemplate.points
    const clampedScore = Math.min(maxItemPoints, Math.max(0, Number(input.manualScore)))

    await prisma.quizAnswer.update({
      where: { id: answer.id },
      data: {
        manualScore: clampedScore,
        finalScore: clampedScore,
        isCorrect: clampedScore >= maxItemPoints * 0.6,
        needsReview: !input.markReviewed,
        reviewerNote: input.reviewerNote?.trim() || null
      }
    })

    const allAnswers = await prisma.quizAnswer.findMany({
      where: { attemptId },
      select: { finalScore: true, manualScore: true, needsReview: true }
    })

    const totalFinal = Number(allAnswers.reduce((s, a) => s + toNum(a.finalScore), 0).toFixed(2))
    const totalManualSum = Number(
      allAnswers.reduce((s, a) => s + (toNumOrNull(a.manualScore) ?? toNum(a.finalScore)), 0).toFixed(2)
    )
    const maxPossible = Math.max(1, answer.attempt.maxPossibleScore)
    const pct = Math.min(100, Number(((totalFinal / maxPossible) * 100).toFixed(2)))
    const stillNeedsReview = allAnswers.some(a => a.needsReview)

    await prisma.quizAttempt.update({
      where: { id: attemptId },
      data: {
        manualScore: totalManualSum,
        finalScore: totalFinal,
        percentageScore: pct,
        needsReview: stillNeedsReview,
        status: stillNeedsReview ? QuizAttemptStatus.SUBMITTED : QuizAttemptStatus.REVIEWED,
        reviewedById: actor.user.id,
        reviewedAt: new Date()
      }
    })

    if (answer.attempt.quizArena.category === QuizCategory.EVALUATION) {
      await this.syncEvaluationToAssessment(
        answer.attempt.quizArena.trainingId,
        answer.attempt.participantId,
        actor.user.id
      )

      await prisma.trainingHistory
        .create({
          data: {
            trainingId: answer.attempt.quizArena.trainingId,
            action: TrainingHistoryAction.ASSESSMENT_GRADED,
            description: `${actor.user.fullName} mereview jawaban kuis "${answer.attempt.quizArena.title}" (Skor akhir: ${totalFinal}/${maxPossible} · ${pct}%).`,
            changedById: actor.user.id,
            changedByName: actor.user.fullName
          }
        })
        .catch(() => undefined)
    }

    return this.listArenaAttemptsForReview(userId, answer.attempt.quizArenaId)
  },

  async listParticipantQuizzes(
    userId: string,
    trainingId: string
  ): Promise<{
    training: { id: string; code: string; title: string }
    quizzes: ParticipantQuizArenaSummaryDTO[]
  }> {
    const { training } = await resolveParticipantTrainingAccess(userId, trainingId)

    const arenas = await prisma.quizArena.findMany({
      where: { trainingId: training.id, deletedAt: null },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
          include: {
            questionTemplate: { select: { type: true } }
          }
        },
        attempts: {
          where: { userId },
          orderBy: { submittedAt: 'desc' },
          select: {
            id: true,
            status: true,
            percentageScore: true,
            xpEarned: true
          }
        }
      }
    })

    return {
      training: { id: training.id, code: training.code, title: training.title },
      quizzes: arenas.map(a => {
        const bestPct = a.attempts.length > 0 ? Math.max(...a.attempts.map(at => toNum(at.percentageScore))) : null
        const totalXp = a.attempts.reduce((sum, at) => sum + at.xpEarned, 0)
        const types = Array.from(new Set(a.items.map(i => i.questionTemplate.type)))

        return {
          id: a.id,
          trainingId: training.id,
          trainingCode: training.code,
          trainingTitle: training.title,
          title: a.title,
          description: a.description,
          category: a.category,
          status: a.status,
          language: a.language,
          questionModePolicy: a.questionModePolicy,
          consistentType: a.consistentType ?? null,
          questionOrder: a.questionOrder,
          streakBonusEnabled: a.streakBonusEnabled,
          allowRetry: a.allowRetry,
          passingScore: a.passingScore,
          maxAttempts: a.maxAttempts,
          itemsCount: a.items.length,
          questionTypes: types,
          myAttemptsCount: a.attempts.length,
          myBestPercentage: bestPct,
          myTotalXp: totalXp,
          myLatestStatus: a.attempts[0]?.status ?? null,
          hasGartic: types.includes(QuizQuestionType.GARTIC_CONCEPT)
        }
      })
    }
  },

  async getParticipantQuizDetail(
    userId: string,
    trainingId: string,
    arenaId: string
  ): Promise<ParticipantQuizDetailDTO> {
    const access = await resolveParticipantTrainingAccess(userId, trainingId)
    const { actor, training, isInstructor } = access

    const arena = await prisma.quizArena.findFirst({
      where: { id: arenaId, trainingId: training.id, deletedAt: null },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
          include: { questionTemplate: true }
        },
        attempts: {
          orderBy: [{ xpEarned: 'desc' }, { percentageScore: 'desc' }],
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                profile: { select: { avatarUrl: true } }
              }
            },
            answers: {
              include: {
                quizItem: {
                  include: { questionTemplate: true }
                }
              }
            }
          }
        }
      }
    })

    if (!arena) {
      throw new QuizArenaServiceError('Kuis / Arena tidak ditemukan.', 404)
    }

    const myAttemptsRaw = arena.attempts.filter(at => at.userId === userId)
    const hasSubmitted = myAttemptsRaw.some(
      at => at.status === QuizAttemptStatus.SUBMITTED || at.status === QuizAttemptStatus.REVIEWED
    )
    const canRevealAnswers = actor.canManageQuiz || isInstructor || hasSubmitted

    const leaderboardMap = new Map<
      string,
      {
        userId: string
        fullName: string
        avatarUrl: string | null
        bestPercentage: number
        bestScore: number
        totalXp: number
        maxStreak: number
        fastestDurationSec: number | null
      }
    >()

    for (const att of arena.attempts) {
      const prev = leaderboardMap.get(att.userId)
      const pct = toNum(att.percentageScore)
      const score = toNum(att.finalScore)
      const dur = att.durationSeconds > 0 ? att.durationSeconds : null

      if (!prev) {
        leaderboardMap.set(att.userId, {
          userId: att.userId,
          fullName: att.user.fullName,
          avatarUrl: att.user.profile?.avatarUrl ?? null,
          bestPercentage: pct,
          bestScore: score,
          totalXp: att.xpEarned,
          maxStreak: att.maxStreak,
          fastestDurationSec: dur
        })
      } else {
        prev.bestPercentage = Math.max(prev.bestPercentage, pct)
        prev.bestScore = Math.max(prev.bestScore, score)
        prev.totalXp += att.xpEarned
        prev.maxStreak = Math.max(prev.maxStreak, att.maxStreak)
        if (dur !== null) {
          prev.fastestDurationSec = prev.fastestDurationSec === null ? dur : Math.min(prev.fastestDurationSec, dur)
        }
      }
    }

    const leaderboard: QuizLeaderboardEntryDTO[] = Array.from(leaderboardMap.values())
      .sort(
        (a, b) =>
          b.totalXp - a.totalXp ||
          b.bestPercentage - a.bestPercentage ||
          (a.fastestDurationSec ?? 999999) - (b.fastestDurationSec ?? 999999)
      )
      .slice(0, 15)
      .map((item, idx) => ({ ...item, rank: idx + 1 }))

    const canDrawInGartic = actor.canManageQuiz || isInstructor || arena.activeGarticDrawerId === userId

    const rawItems =
      arena.questionOrder === QuizQuestionOrder.RANDOM ? [...arena.items].sort(() => Math.random() - 0.5) : arena.items

    const items: ParticipantQuizItemDTO[] = rawItems.map(it => {
      const tpl = it.questionTemplate
      const points = it.pointsOverride ?? tpl.points
      const timerSeconds = it.timerOverride ?? tpl.timerSeconds

      const dto: ParticipantQuizItemDTO = {
        id: it.id,
        orderIndex: it.orderIndex,
        type: tpl.type,
        language: tpl.language,
        title: tpl.title,
        prompt: tpl.prompt,
        clue: tpl.clue,
        points,
        timerSeconds
      }

      if (tpl.type === QuizQuestionType.MULTIPLE_CHOICE) {
        const rawChoices = ((tpl.optionsJson as { choices?: MultipleChoiceOption[] } | null)?.choices ??
          []) as MultipleChoiceOption[]
        dto.choices = rawChoices.map(c => ({ id: c.id, text: c.text, color: c.color }))
        if (canRevealAnswers) {
          dto.reveal = {
            correctOptionIds: rawChoices.filter(c => c.isCorrect).map(c => c.id)
          }
        }
      } else if (tpl.type === QuizQuestionType.WORD_BLANK) {
        const wb = (tpl.optionsJson as WordBlankPayload | null) ?? { pattern: '', answer: '' }
        dto.wordBlank = {
          pattern: (wb.pattern || '').toLowerCase(),
          lengthHint: wb.answer.replace(/\s+/g, '').length
        }
        if (canRevealAnswers) {
          dto.reveal = { wordAnswer: wb.answer }
        }
      } else if (tpl.type === QuizQuestionType.CARD_FLIP) {
        const cf = (tpl.optionsJson as CardFlipPayload | null) ?? { frontText: '', backText: '' }
        dto.cardFlip = {
          frontText: cf.frontText,
          backText: cf.backText,
          flipHint: cf.flipHint ?? null
        }
      } else if (tpl.type === QuizQuestionType.ESSAY) {
        const rubric = (tpl.rubricJson as EssayRubricPayload | null) ?? null
        if (canRevealAnswers) {
          dto.reveal = { sampleAnswer: rubric?.sampleAnswer ?? null }
        }
      } else if (tpl.type === QuizQuestionType.GARTIC_CONCEPT) {
        const gc = (tpl.optionsJson as GarticConceptPayload | null) ?? { targetWord: '' }
        dto.gartic = {
          categoryHint: gc.categoryHint ?? null,
          drawDurationSec: gc.drawDurationSec ?? 60,
          letterHint: buildGarticLetterHint(gc.targetWord)
        }
        if (canRevealAnswers || actor.canManageQuiz || isInstructor || arena.activeGarticDrawerId === userId) {
          dto.reveal = { garticTargetWord: gc.targetWord }
        }
      }

      return dto
    })

    const myAttempts: ParticipantQuizAttemptResultDTO[] = myAttemptsRaw.map(att => ({
      id: att.id,
      status: att.status,
      autoScore: toNum(att.autoScore),
      manualScore: toNumOrNull(att.manualScore),
      finalScore: toNum(att.finalScore),
      maxPossibleScore: att.maxPossibleScore,
      percentageScore: toNum(att.percentageScore),
      xpEarned: att.xpEarned,
      maxStreak: att.maxStreak,
      durationSeconds: att.durationSeconds,
      needsReview: att.needsReview,
      submittedAt: att.submittedAt ? att.submittedAt.toISOString() : null,
      answers: att.answers.map(ans => {
        const tpl = ans.quizItem.questionTemplate
        let correctInfo: ParticipantQuizAttemptResultDTO['answers'][number]['correctInfo']

        if (tpl.type === QuizQuestionType.MULTIPLE_CHOICE) {
          const rawChoices = ((tpl.optionsJson as { choices?: MultipleChoiceOption[] } | null)?.choices ??
            []) as MultipleChoiceOption[]
          correctInfo = { correctOptionIds: rawChoices.filter(c => c.isCorrect).map(c => c.id) }
        } else if (tpl.type === QuizQuestionType.WORD_BLANK) {
          const wb = (tpl.optionsJson as WordBlankPayload | null) ?? { pattern: '', answer: '' }
          correctInfo = { wordAnswer: wb.answer }
        } else if (tpl.type === QuizQuestionType.ESSAY) {
          const rubric = (tpl.rubricJson as EssayRubricPayload | null) ?? null
          correctInfo = { sampleAnswer: rubric?.sampleAnswer ?? null }
        } else if (tpl.type === QuizQuestionType.GARTIC_CONCEPT) {
          const gc = (tpl.optionsJson as GarticConceptPayload | null) ?? { targetWord: '' }
          correctInfo = { garticTargetWord: gc.targetWord }
        }

        return {
          id: ans.id,
          quizItemId: ans.quizItemId,
          questionType: tpl.type,
          prompt: tpl.prompt,
          maxPoints: ans.quizItem.pointsOverride ?? tpl.points,
          isCorrect: ans.isCorrect,
          matchedKeywords: Array.isArray(ans.matchedKeywordsJson)
            ? (ans.matchedKeywordsJson as Array<{ phrase: string; weightPoints: number }>)
            : [],
          autoScore: toNum(ans.autoScore),
          manualScore: toNumOrNull(ans.manualScore),
          finalScore: toNum(ans.finalScore),
          needsReview: ans.needsReview,
          reviewerNote: ans.reviewerNote,
          answerJson: (ans.answerJson as Record<string, unknown> | null) ?? null,
          correctInfo
        }
      })
    }))

    const types = Array.from(new Set(arena.items.map(i => i.questionTemplate.type)))
    const bestPct = myAttempts.length > 0 ? Math.max(...myAttempts.map(a => a.percentageScore)) : null

    return {
      arena: {
        id: arena.id,
        trainingId: training.id,
        trainingCode: training.code,
        trainingTitle: training.title,
        title: arena.title,
        description: arena.description,
        category: arena.category,
        status: arena.status,
        language: arena.language,
        questionModePolicy: arena.questionModePolicy,
        consistentType: arena.consistentType ?? null,
        questionOrder: arena.questionOrder,
        streakBonusEnabled: arena.streakBonusEnabled,
        allowRetry: arena.allowRetry,
        passingScore: arena.passingScore,
        maxAttempts: arena.maxAttempts,
        itemsCount: arena.items.length,
        questionTypes: types,
        myAttemptsCount: myAttempts.length,
        myBestPercentage: bestPct,
        myTotalXp: myAttempts.reduce((s, a) => s + a.xpEarned, 0),
        myLatestStatus: myAttempts[0]?.status ?? null,
        hasGartic: types.includes(QuizQuestionType.GARTIC_CONCEPT),
        activeGarticDataUrl: arena.activeGarticDataUrl,
        activeGarticPromptId: arena.activeGarticPromptId,
        activeGarticDrawerId: arena.activeGarticDrawerId,
        activeGarticUpdatedAt: arena.activeGarticUpdatedAt ? arena.activeGarticUpdatedAt.toISOString() : null
      },
      canDrawInGartic,
      items,
      myAttempts,
      leaderboard
    }
  },

  async submitQuizAttempt(
    userId: string,
    trainingId: string,
    arenaId: string,
    input: SubmitQuizAttemptInput
  ): Promise<ParticipantQuizDetailDTO> {
    const access = await resolveParticipantTrainingAccess(userId, trainingId)
    const { actor, training, participantId } = access

    const arena = await prisma.quizArena.findFirst({
      where: { id: arenaId, trainingId: training.id, deletedAt: null },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
          include: { questionTemplate: true }
        },
        attempts: {
          where: { userId },
          select: { id: true }
        }
      }
    })

    if (!arena) {
      throw new QuizArenaServiceError('Kuis / Arena tidak ditemukan.', 404)
    }

    if (arena.status === QuizArenaStatus.LOCKED && !actor.canManageQuiz) {
      throw new QuizArenaServiceError('Kuis / Arena ini sedang dikunci oleh Pegawai atau Admin.', 403)
    }

    if (!arena.allowRetry && arena.attempts.length > 0 && !actor.canManageQuiz) {
      throw new QuizArenaServiceError(
        'Kuis ini hanya mengizinkan 1 kali pengerjaan dan kamu sudah mengumpulkannya.',
        400
      )
    }

    if (arena.maxAttempts && arena.attempts.length >= arena.maxAttempts && !actor.canManageQuiz) {
      throw new QuizArenaServiceError(
        `Kamu telah mencapai batas maksimal ${arena.maxAttempts} kali percobaan pada kuis ini.`,
        400
      )
    }

    const answerInputMap = new Map(input.answers.map(a => [a.quizItemId, a]))
    let totalAutoScore = 0
    let maxPossibleScore = 0
    let totalXp = 0
    let streak = 0
    let maxStreak = 0
    let anyNeedsReview = false

    const evaluatedRows: Array<{
      quizItemId: string
      answerJson: Prisma.InputJsonValue
      isCorrect: boolean | null
      matchedKeywordsJson: Prisma.InputJsonValue
      autoScore: number
      finalScore: number
      needsReview: boolean
    }> = []

    for (const item of arena.items) {
      const tpl = item.questionTemplate
      const itemMax = item.pointsOverride ?? tpl.points
      const itemTimer = item.timerOverride ?? tpl.timerSeconds
      maxPossibleScore += itemMax

      const submittedAns = answerInputMap.get(item.id)
      const evalRes = evaluateQuizItemScore({
        type: tpl.type,
        maxPoints: itemMax,
        timerSeconds: itemTimer,
        optionsJson: tpl.optionsJson,
        rubricJson: tpl.rubricJson,
        answer: submittedAns ?? {},
        currentStreak: streak,
        streakBonusEnabled: arena.streakBonusEnabled
      })

      streak = evalRes.nextStreak
      maxStreak = Math.max(maxStreak, streak)
      totalAutoScore += evalRes.autoScore
      totalXp += evalRes.xpBonus
      if (evalRes.needsReview) anyNeedsReview = true

      evaluatedRows.push({
        quizItemId: item.id,
        answerJson: (submittedAns ?? {}) as Prisma.InputJsonValue,
        isCorrect: evalRes.isCorrect,
        matchedKeywordsJson: evalRes.matchedKeywords as Prisma.InputJsonValue,
        autoScore: evalRes.autoScore,
        finalScore: evalRes.autoScore,
        needsReview: evalRes.needsReview
      })
    }

    const percentageScore =
      maxPossibleScore > 0 ? Math.min(100, Number(((totalAutoScore / maxPossibleScore) * 100).toFixed(2))) : 0

    await prisma.quizAttempt.create({
      data: {
        quizArenaId: arena.id,
        userId,
        participantId,
        status: anyNeedsReview ? QuizAttemptStatus.SUBMITTED : QuizAttemptStatus.REVIEWED,
        autoScore: Number(totalAutoScore.toFixed(2)),
        finalScore: Number(totalAutoScore.toFixed(2)),
        maxPossibleScore,
        percentageScore,
        xpEarned: totalXp,
        maxStreak,
        durationSeconds: Math.max(0, Number(input.durationSeconds ?? 0)),
        needsReview: anyNeedsReview,
        submittedAt: new Date(),
        answers: {
          create: evaluatedRows
        }
      }
    })

    if (arena.category === QuizCategory.EVALUATION && participantId) {
      await this.syncEvaluationToAssessment(training.id, participantId, userId)
    }

    return this.getParticipantQuizDetail(userId, training.id, arena.id)
  },

  async updateGarticCanvas(
    userId: string,
    trainingId: string,
    arenaId: string,
    input: { promptId?: string | null; dataUrl: string | null }
  ) {
    const access = await resolveParticipantTrainingAccess(userId, trainingId)
    const arena = await prisma.quizArena.findFirst({
      where: { id: arenaId, trainingId: access.training.id, deletedAt: null },
      select: { id: true, status: true, category: true, activeGarticDrawerId: true }
    })

    if (!arena) {
      throw new QuizArenaServiceError('Arena Gartic tidak ditemukan.', 404)
    }
    if (arena.status === QuizArenaStatus.LOCKED && !access.actor.canManageQuiz) {
      throw new QuizArenaServiceError('Arena sedang dikunci.', 403)
    }

    const updated = await prisma.quizArena.update({
      where: { id: arena.id },
      data: {
        activeGarticDataUrl: input.dataUrl,
        activeGarticPromptId: input.promptId ?? undefined,
        activeGarticDrawerId: userId,
        activeGarticUpdatedAt: new Date()
      },
      select: {
        id: true,
        activeGarticDataUrl: true,
        activeGarticPromptId: true,
        activeGarticDrawerId: true,
        activeGarticUpdatedAt: true
      }
    })

    return {
      ...updated,
      activeGarticUpdatedAt: updated.activeGarticUpdatedAt ? updated.activeGarticUpdatedAt.toISOString() : null
    }
  },

  /**
   * Papan Peringkat Gamifikasi Realtime (bisa difilter per Pelatihan atau Global lintas pelatihan),
   * dapat dilihat seluruh peserta, pelatih, pegawai, maupun admin.
   */
  async getGamificationLeaderboard(
    userId: string,
    filters?: { scope?: 'TRAINING' | 'GLOBAL'; trainingId?: string }
  ): Promise<{
    scope: 'TRAINING' | 'GLOBAL'
    trainingId: string | null
    entries: QuizLeaderboardEntryDTO[]
  }> {
    await resolveActor(userId)

    let targetTrainingId: string | null = null
    if (filters?.trainingId?.trim()) {
      const tr = await assertTrainingExists(filters.trainingId)
      targetTrainingId = tr.id
    }

    const scope: 'TRAINING' | 'GLOBAL' = filters?.scope === 'TRAINING' && targetTrainingId ? 'TRAINING' : 'GLOBAL'

    const [attempts, roomPlayers] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: {
          status: { in: [QuizAttemptStatus.SUBMITTED, QuizAttemptStatus.REVIEWED] },
          quizArena: {
            deletedAt: null,
            ...(scope === 'TRAINING' && targetTrainingId ? { trainingId: targetTrainingId } : {})
          }
        },
        select: {
          userId: true,
          finalScore: true,
          percentageScore: true,
          xpEarned: true,
          maxStreak: true,
          durationSeconds: true,
          user: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          },
          quizArena: {
            select: {
              training: { select: { code: true, title: true } }
            }
          }
        }
      }),
      prisma.quizArenaRoomPlayer.findMany({
        where: {
          room: {
            quizArena: {
              deletedAt: null,
              ...(scope === 'TRAINING' && targetTrainingId ? { trainingId: targetTrainingId } : {})
            }
          }
        },
        select: {
          userId: true,
          score: true,
          xpEarned: true,
          maxStreak: true,
          user: {
            select: {
              id: true,
              fullName: true,
              profile: { select: { avatarUrl: true } }
            }
          },
          room: {
            select: {
              quizArena: {
                select: {
                  training: { select: { code: true, title: true } }
                }
              }
            }
          }
        }
      })
    ])

    const agg = new Map<
      string,
      {
        userId: string
        fullName: string
        avatarUrl: string | null
        trainingCode: string | null
        trainingTitle: string | null
        bestPercentage: number
        bestScore: number
        totalXp: number
        maxStreak: number
        fastestDurationSec: number | null
      }
    >()

    for (const att of attempts) {
      const pct = toNum(att.percentageScore)
      const score = toNum(att.finalScore)
      const dur = att.durationSeconds > 0 ? att.durationSeconds : null
      const cur = agg.get(att.userId)
      if (!cur) {
        agg.set(att.userId, {
          userId: att.userId,
          fullName: att.user.fullName,
          avatarUrl: att.user.profile?.avatarUrl ?? null,
          trainingCode: att.quizArena.training.code,
          trainingTitle: att.quizArena.training.title,
          bestPercentage: pct,
          bestScore: score,
          totalXp: att.xpEarned,
          maxStreak: att.maxStreak,
          fastestDurationSec: dur
        })
      } else {
        cur.bestPercentage = Math.max(cur.bestPercentage, pct)
        cur.bestScore = Math.max(cur.bestScore, score)
        cur.totalXp += att.xpEarned
        cur.maxStreak = Math.max(cur.maxStreak, att.maxStreak)
        if (dur !== null) {
          cur.fastestDurationSec = cur.fastestDurationSec === null ? dur : Math.min(cur.fastestDurationSec, dur)
        }
      }
    }

    for (const rp of roomPlayers) {
      const cur = agg.get(rp.userId)
      if (!cur) {
        agg.set(rp.userId, {
          userId: rp.userId,
          fullName: rp.user.fullName,
          avatarUrl: rp.user.profile?.avatarUrl ?? null,
          trainingCode: rp.room.quizArena.training.code,
          trainingTitle: rp.room.quizArena.training.title,
          bestPercentage: rp.score > 0 ? 100 : 0,
          bestScore: rp.score,
          totalXp: rp.xpEarned,
          maxStreak: rp.maxStreak,
          fastestDurationSec: null
        })
      } else {
        cur.bestScore = Math.max(cur.bestScore, rp.score)
        cur.totalXp += rp.xpEarned
        cur.maxStreak = Math.max(cur.maxStreak, rp.maxStreak)
      }
    }

    const entries: QuizLeaderboardEntryDTO[] = Array.from(agg.values())
      .sort(
        (a, b) =>
          b.totalXp - a.totalXp ||
          b.bestPercentage - a.bestPercentage ||
          b.maxStreak - a.maxStreak ||
          (a.fastestDurationSec ?? 999999) - (b.fastestDurationSec ?? 999999)
      )
      .slice(0, 50)
      .map((item, idx) => ({ ...item, rank: idx + 1 }))

    return {
      scope,
      trainingId: targetTrainingId,
      entries
    }
  }
}
