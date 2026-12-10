import type {
  AssessmentComponent,
  AssessmentStatus,
  ParticipantAssessment
} from '@/types/apps/assessmentTypes'

function toNumberOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null
  const num = Number(val)
  return Number.isNaN(num) ? null : Math.round(num)
}

function computeGrade(score: number): string {
  if (score >= 85) return 'A'
  if (score >= 75) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}

export function mapParticipantToAssessment(params: {
  participant: any
  assessment?: any | null
  attendanceScore?: number | null
}): ParticipantAssessment {
  const { participant, assessment, attendanceScore = null } = params
  const user = participant.user ?? {}
  const profile = user.participantProfile ?? {}
  const training = participant.training ?? {}

  const leadInstructor =
    training.instructors?.find((inst: any) => inst.isLead) ??
    training.instructors?.[0] ??
    null
  const trainerName =
    leadInstructor?.trainerProfile?.user?.fullName ?? 'Instruktur Pelatihan'

  const attScore =
    toNumberOrNull(assessment?.attendanceScore) ?? toNumberOrNull(attendanceScore)
  const theoryScore = toNumberOrNull(assessment?.examScore)
  const practiceScore =
    toNumberOrNull(assessment?.practiceScore) ?? toNumberOrNull(assessment?.taskScore)

  const components: AssessmentComponent[] = [
    {
      id: `${participant.id}-attendance`,
      name: 'Kehadiran',
      type: 'attendance',
      score: attScore
    },
    {
      id: `${participant.id}-theory`,
      name: 'Teori',
      type: 'theory',
      score: theoryScore
    },
    {
      id: `${participant.id}-practical`,
      name: 'Praktik',
      type: 'practical',
      score: practiceScore
    }
  ]

  const passingScore = Number(training.passingScore ?? 75)
  const validScores = components
    .map(c => c.score)
    .filter((s): s is number => s !== null)

  let finalScore = toNumberOrNull(assessment?.finalScore)
  if (finalScore === null && validScores.length === components.length) {
    finalScore = Math.round(
      validScores.reduce((sum, cur) => sum + cur, 0) / components.length
    )
  }

  let status: AssessmentStatus = 'pending'
  let letterGrade: string | null = assessment?.gradeLabel ?? null

  if (finalScore !== null) {
    letterGrade = letterGrade || computeGrade(finalScore)
    status = finalScore >= passingScore ? 'passed' : 'failed'
  } else if (
    assessment?.status === 'PASSED' ||
    assessment?.isPassed === true
  ) {
    status = 'passed'
  } else if (assessment?.status === 'FAILED') {
    status = 'failed'
  }

  const lastUpdatedBy =
    assessment?.gradedBy?.fullName ??
    (assessment ? 'Administrator' : 'Belum Dinilai')

  return {
    id: assessment?.id ?? participant.id,
    participant: {
      id: participant.id,
      participantCode:
        profile.participantCode ??
        `PST-${String(user.publicId ?? participant.id).slice(0, 6).toUpperCase()}`,
      fullName: user.fullName ?? 'Peserta',
      email: user.email ?? '-',
      institution:
        profile.institution ?? profile.companyName ?? profile.businessName ?? '-'
    },
    training: {
      trainingId: String(training.id ?? participant.trainingId),
      trainingName: training.title ?? 'Pelatihan',
      trainingBatch: training.batchLabel ?? training.code ?? '-',
      status: String(training.status ?? 'ongoing').toLowerCase(),
      startDate: training.startDate
        ? new Date(training.startDate).toISOString()
        : undefined,
      endDate: training.endDate
        ? new Date(training.endDate).toISOString()
        : undefined
    },
    trainerName,
    components,
    finalScore,
    letterGrade,
    status,
    adminNotes: assessment?.feedback ?? '',
    updatedAt: (assessment?.updatedAt ?? participant.updatedAt ?? new Date()).toISOString
      ? new Date(assessment?.updatedAt ?? participant.updatedAt ?? Date.now()).toISOString()
      : new Date().toISOString(),
    lastUpdatedBy
  }
}
