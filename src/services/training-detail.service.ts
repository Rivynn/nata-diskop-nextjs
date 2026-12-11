import {
  AttendanceCheckInMethod,
  AssessmentStatus,
  DocumentVerificationStatus,
  ParticipantAttendanceStatus,
  RegistrationHistoryAction,
  RegistrationStatus,
  SessionAttendanceStatus,
  TrainingHistoryAction,
  TrainingInstructorRole,
  TrainingLevel,
  TrainingMaterialType,
  TrainingMethod,
  TrainingStatus,
  type PrismaClient
} from '@/generated/prisma/client'
import { TrainingServiceError } from '@/services/training.service'

/* ============================================================================
   EXPORTED TYPES
============================================================================ */

export type ApplicantStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'waiting'
  | 'revision'

export type DocumentStatus = 'pending' | 'verified' | 'invalid' | 'missing'

export type AttendanceStatusKey =
  | 'registered'
  | 'confirmed'
  | 'attended'
  | 'absent'

export type SessionAttendanceStatusKey =
  | 'present'
  | 'late'
  | 'excused'
  | 'absent'

export type AttendanceMethodKey =
  | 'self'
  | 'face-recognition'
  | 'qr-code'
  | 'manual'

export type AttendanceActorItem = {
  name: string
  role: 'Peserta' | 'Pelatih' | 'Admin'
  avatar: string
}

export type AttendanceAttachmentItem = {
  name: string
  url: string
  type: string
}

export type AttendanceAuditLogItem = {
  id: string
  actor: AttendanceActorItem
  action: string
  description: string
  timestamp: string
}

export type AttendanceRecordItem = {
  id: string
  sessionId: string
  participantId: string
  avatar: string
  name: string
  email: string
  institution: string
  status: SessionAttendanceStatusKey
  method: AttendanceMethodKey
  checkIn: string | null
  recordedBy: AttendanceActorItem
  recordedAt: string
  excuseReason: string
  attachment: AttendanceAttachmentItem | null
  excuseVerified: boolean
  excuseVerifiedBy: AttendanceActorItem | null
  excuseVerifiedAt: string | null
  notes: string
  auditLogs: AttendanceAuditLogItem[]
}

export type SessionStatusKey =
  | 'scheduled'
  | 'ongoing'
  | 'completed'
  | 'cancelled'

export type SessionMaterialRecord = {
  id: string
  title: string
  description: string
  instructorName: string
  instructorId: string | null
  startTime: string
  endTime: string
  durationMinutes: number
}

export type SessionRecord = {
  id: string
  sessionNumber?: number
  title: string
  description: string
  date: string
  startTime: string
  endTime: string
  location: string
  instructor: string
  status: SessionStatusKey
  materials?: SessionMaterialRecord[]
}

export type GradeLetterKey = 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'E'
export type AssessmentStatusKey = 'passed' | 'failed' | 'incomplete'

export type GradeRuleItem = {
  grade: GradeLetterKey
  min: number
  max: number
}

export type AssessmentHistoryItem = {
  id: string
  actor: string
  action: string
  reason: string
  before: string
  after: string
  timestamp: string
}

export type AssessmentPolicyConfig = {
  passingScore: number
  attendanceMinimum: number
  theoryWeight: number
  practiceWeight: number
  gradeRules: GradeRuleItem[]
}

export type AssessmentRecordItem = {
  id: string
  avatar: string
  name: string
  email: string
  institution: string
  attendance: number
  theoryScore: number | null
  practiceScore: number | null
  finalScore: number | null
  manualStatus: 'auto' | AssessmentStatusKey | null
  status: AssessmentStatusKey
  updatedAt: string
  correctionReason?: string
  history: AssessmentHistoryItem[]
}

export type ApplicantDocument = {
  id: string
  name: string
  description: string
  fileName: string
  status: DocumentStatus
}

export type ApplicantRecord = {
  id: string
  avatar: string
  name: string
  nik: string
  birthPlace: string
  birthDate: string
  gender: string
  email: string
  phone: string
  address: string
  education: string
  employmentStatus: string
  occupation: string
  organization: string
  motivation: string
  goals: string
  registeredAt: string
  status: ApplicantStatus
  reviewer: string
  reviewedAt: string
  decisionNote: string
  documents: ApplicantDocument[]
}

export type ParticipantRecord = {
  id: string
  applicantId: string
  avatar: string
  name: string
  email: string
  phone: string
  occupation: string
  organization: string
  approvedAt: string
  reviewer: string
  attendance: AttendanceStatusKey
}

export type EvaluationReviewSource = 'participant' | 'internal'
export type EvaluationReviewStatus = 'submitted' | 'pending'

export type EvaluationRecordItem = {
  id: string
  source: EvaluationReviewSource
  name: string
  institution: string
  avatar: string
  submittedAt: string
  overall: number
  material: number
  facility: number
  organization: number
  relevance: number
  comment: string
  status: EvaluationReviewStatus
}

export type CertificateStatusKey = 'ready' | 'issued' | 'incomplete'

export type CertificateIssuerItem = {
  id: string
  name: string
  position: string
  avatarUrl: string
}

export type CertificateParticipantItem = {
  id: string
  name: string
  email: string
  phone: string
  institution: string
  avatarUrl: string
  finalScore: number | null
  evaluationSubmitted: boolean
  reviewSubmitted: boolean
  status: CertificateStatusKey
  certificateNumber: string
  issuedAt: string | null
  notes: string
}

export type PostTrainingEmploymentStatus =
  | 'working'
  | 'looking'
  | 'not_looking'
  | 'not_submitted'

export type PostTrainingSessionStatus = 'scheduled' | 'open' | 'closed'

export type PostTrainingParticipantItem = {
  id: string
  avatar: string
  name: string
  email: string
  phone: string
  training: string
  completedAt: string
}

export type PostTrainingResponseItem = {
  participantId: string
  employmentStatus: PostTrainingEmploymentStatus
  jobTitle: string
  company: string
  employmentType: string
  jobSearchDuration: string
  obstacles: string[]
  otherObstacle: string
  notes: string
  submittedAt: string
  needsFollowUp: boolean
  followUpNote: string
}

export type PostTrainingSessionItem = {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
  status: PostTrainingSessionStatus
  createdAt: string
  responses: PostTrainingResponseItem[]
}

export type ActivityCategoryKey =
  | 'training'
  | 'material'
  | 'schedule'
  | 'assessment'
  | 'attendance'
  | 'system'

export type ActivityLevelKey = 'success' | 'info' | 'warning' | 'error'

export type ActivityLogItem = {
  id: string
  action: string
  description: string
  category: ActivityCategoryKey
  level: ActivityLevelKey
  actor: string
  role: string
  createdAt: string
  ipAddress: string
  module: string
  changes?: Array<{
    field: string
    before: string
    after: string
  }>
}

export type TrainingDetailRecord = {
  id: string
  slug: string
  code: string
  title: string
  subtitle: string
  category: string
  level: 'beginner' | 'intermediate' | 'advanced'
  levelLabel: string
  formatLabel: string
  statusLabel: string
  shortDescription: string
  description: string
  cover: string | null
  featured: boolean
  status: 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled'
  schedule: {
    startDate: string | null
    endDate: string | null
    durationDays: number
    startTime: string | null
    endTime: string | null
    timezone: string | null
    venue: string | null
    address: string | null
    meetingUrl: string | null
    format: 'offline' | 'online' | 'hybrid'
  }
  registration: {
    openAt: string | null
    closeAt: string | null
    quota: number
    registered: number
    waitingList: number
    isOpen: boolean
    waitingListEnabled: boolean
  }
  target: {
    audience: string | null
    requirements: string[]
  }
  certificate: {
    available: boolean
    issuer: string | null
    passingScore: number
  }
  assessmentPolicy: AssessmentPolicyConfig
  partner: {
    isCollaborative: boolean
    vendorId?: number | null
    companyName: string | null
    companyLogo: string | null
    companyWebsite: string | null
    collaborationType: string | null
    description: string | null
  }
  isPublished?: boolean
  isFeatured?: boolean
  sessionProgress?: {
    total: number
    completed: number
    ongoing: number
    scheduled: number
    cancelled: number
    percent: number
  }
  sessions: SessionRecord[]
  attendanceRecords: AttendanceRecordItem[]
  assessmentRecords: AssessmentRecordItem[]
  speakers: Array<{
    id: string
    name: string
    avatar: string | null
    position: string | null
    organization: string | null
    bio?: string | null
    rating: number | null
    reviewCount: number
    expertise: string[]
    role: string
    isLead: boolean
    isHead?: boolean
  }>
  skills: string[]
  outcomes: string[]
  advantages: Array<{
    icon: string
    title: string
    description: string
  }>
  applicants: ApplicantRecord[]
  participants: ParticipantRecord[]
  removedParticipants?: ParticipantRecord[]
  evaluations: EvaluationRecordItem[]
  certificateIssuers: CertificateIssuerItem[]
  certificateParticipants: CertificateParticipantItem[]
  postTrainingParticipants: PostTrainingParticipantItem[]
  postTrainingSessions: PostTrainingSessionItem[]
  activityLogs: ActivityLogItem[]
  sessionsCount: number
  materialsCount: number
  assessmentsCount: number
  certificatesCount: number
  postTrainingSessionsCount: number
  updatedAt: string
}

export type SpeakerRecord = TrainingDetailRecord['speakers'][number]

/* ============================================================================
   MAPPERS & HELPERS
============================================================================ */

async function assertActorIsAdmin(
  prisma: PrismaClient,
  actorId?: string | null
): Promise<void> {
  if (!actorId) {
    throw new TrainingServiceError(
      'Hanya Administrator yang memiliki izin melakukan tindakan ini.',
      403
    )
  }

  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    select: {
      isPrimaryAdmin: true,
      roles: {
        where: { role: { isActive: true } },
        select: {
          role: {
            select: { name: true, panel: true }
          }
        }
      }
    }
  })

  const isAdmin =
    Boolean(actor?.isPrimaryAdmin) ||
    Boolean(
      actor?.roles?.some(
        ur =>
          ur.role.panel === 'ADMIN' ||
          ['ADMIN', 'SUPER_ADMIN'].includes(String(ur.role.name).toUpperCase())
      )
    )

  if (!isAdmin) {
    throw new TrainingServiceError(
      'Hanya Administrator yang memiliki izin untuk menghapus atau memulihkan peserta.',
      403
    )
  }
}

function parseStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(item => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
}

function parseJsonObject(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return raw as Record<string, unknown>
}

function parseChangeArray(
  raw: unknown
): Array<{ field: string; before: string; after: string }> {
  if (!Array.isArray(raw)) return []
  return raw
    .map(item => {
      if (!item || typeof item !== 'object') return null
      const obj = item as Record<string, unknown>
      return {
        field: String(obj.field ?? ''),
        before: String(obj.before ?? '-'),
        after: String(obj.after ?? '-')
      }
    })
    .filter(
      (item): item is { field: string; before: string; after: string } =>
        Boolean(item && item.field)
    )
}

function mapLevelKey(
  level: TrainingLevel
): 'beginner' | 'intermediate' | 'advanced' {
  if (level === TrainingLevel.INTERMEDIATE) return 'intermediate'
  if (level === TrainingLevel.ADVANCED) return 'advanced'
  return 'beginner'
}

function mapLevelLabel(level: TrainingLevel): string {
  if (level === TrainingLevel.INTERMEDIATE) return 'Menengah'
  if (level === TrainingLevel.ADVANCED) return 'Lanjutan'
  return 'Pemula'
}

function mapFormatKey(method: TrainingMethod): 'offline' | 'online' | 'hybrid' {
  if (method === TrainingMethod.ONLINE) return 'online'
  if (method === TrainingMethod.HYBRID) return 'hybrid'
  return 'offline'
}

function mapFormatLabel(method: TrainingMethod): string {
  if (method === TrainingMethod.ONLINE) return 'Online'
  if (method === TrainingMethod.HYBRID) return 'Hybrid'
  return 'Tatap Muka'
}

function mapUiStatus(
  status: TrainingStatus,
  isPublished: boolean
): 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled' {
  if (status === TrainingStatus.CANCELLED) return 'cancelled'
  if (status === TrainingStatus.COMPLETED) return 'completed'
  if (status === TrainingStatus.ONGOING) return 'ongoing'
  if (status === TrainingStatus.DRAFT) return 'draft'
  return isPublished ? 'published' : 'draft'
}

function mapStatusLabel(status: TrainingStatus, isPublished: boolean): string {
  if (status === TrainingStatus.CANCELLED) return 'Dibatalkan'
  if (status === TrainingStatus.COMPLETED) return 'Selesai'
  if (status === TrainingStatus.ONGOING) return 'Berlangsung'
  if (status === TrainingStatus.DRAFT) return 'Draft'
  return isPublished ? 'Dipublikasikan' : 'Draft'
}

function computeDurationDays(start: Date | null, end: Date | null): number {
  if (!start || !end) return 1
  const diffMs = end.getTime() - start.getTime()
  if (Number.isNaN(diffMs) || diffMs < 0) return 1
  return Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1)
}

function mapDbRegStatus(status: RegistrationStatus): ApplicantStatus {
  if (status === RegistrationStatus.APPROVED) return 'approved'
  if (status === RegistrationStatus.REJECTED) return 'rejected'
  if (status === RegistrationStatus.WAITLISTED) return 'waiting'
  return 'pending'
}

function mapUiRegStatusToDb(status: ApplicantStatus): RegistrationStatus {
  if (status === 'approved') return RegistrationStatus.APPROVED
  if (status === 'rejected') return RegistrationStatus.REJECTED
  if (status === 'waiting') return RegistrationStatus.WAITLISTED
  return RegistrationStatus.PENDING
}

function mapDbDocStatus(
  status?: DocumentVerificationStatus | null
): DocumentStatus {
  if (status === DocumentVerificationStatus.APPROVED) return 'verified'
  if (status === DocumentVerificationStatus.REJECTED) return 'invalid'
  return 'pending'
}

function mapUiDocStatusToDb(
  status: DocumentStatus
): DocumentVerificationStatus {
  if (status === 'verified') return DocumentVerificationStatus.APPROVED
  if (status === 'invalid' || status === 'missing') {
    return DocumentVerificationStatus.REJECTED
  }
  return DocumentVerificationStatus.PENDING
}

function mapDbParticipantToAttendance(
  attendanceStatus: ParticipantAttendanceStatus,
  sessionAttendances: Array<{ status: SessionAttendanceStatus }>
): AttendanceStatusKey {
  if (
    attendanceStatus === ParticipantAttendanceStatus.COMPLETED ||
    attendanceStatus === ParticipantAttendanceStatus.ATTENDED
  ) {
    return 'attended'
  }
  if (
    attendanceStatus === ParticipantAttendanceStatus.ABSENT ||
    attendanceStatus === ParticipantAttendanceStatus.CANCELLED
  ) {
    return 'absent'
  }
  if (
    sessionAttendances.some(
      a =>
        a.status === SessionAttendanceStatus.PRESENT ||
        a.status === SessionAttendanceStatus.LATE
    )
  ) {
    return 'attended'
  }
  return 'registered'
}

function mapUiAttendanceToDb(
  attendance: AttendanceStatusKey
): ParticipantAttendanceStatus {
  if (attendance === 'attended') return ParticipantAttendanceStatus.ATTENDED
  if (attendance === 'absent') return ParticipantAttendanceStatus.ABSENT
  return ParticipantAttendanceStatus.REGISTERED
}

function mapEmploymentFromDb(
  raw: string | null | undefined,
  isEmployed?: boolean | null
): PostTrainingEmploymentStatus {
  const val = String(raw || '').toUpperCase()
  if (val === 'EMPLOYED' || val === 'SELF_EMPLOYED' || isEmployed) {
    return 'working'
  }
  if (val === 'UNEMPLOYED') return 'looking'
  if (val === 'STUDYING') return 'not_looking'
  return 'not_submitted'
}

function mapEmploymentToDb(status: PostTrainingEmploymentStatus): {
  employmentStatus: 'EMPLOYED' | 'UNEMPLOYED' | 'STUDYING'
  isEmployed: boolean
} {
  if (status === 'working') {
    return { employmentStatus: 'EMPLOYED', isEmployed: true }
  }
  if (status === 'not_looking') {
    return { employmentStatus: 'STUDYING', isEmployed: false }
  }
  return { employmentStatus: 'UNEMPLOYED', isEmployed: false }
}

function mapTrainingSessionStatusFromDb(
  status: string | null | undefined
): SessionStatusKey {
  const val = String(status || '').toUpperCase()
  if (val === 'ONGOING') return 'ongoing'
  if (val === 'COMPLETED') return 'completed'
  if (val === 'CANCELLED') return 'cancelled'
  return 'scheduled'
}

function mapTrainingSessionStatusToDb(
  status: SessionStatusKey | string | undefined
): 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED' {
  const val = String(status || '').toLowerCase()
  if (val === 'ongoing') return 'ONGOING'
  if (val === 'completed') return 'COMPLETED'
  if (val === 'cancelled') return 'CANCELLED'
  return 'SCHEDULED'
}

function mapSessionAttendanceStatusFromDb(
  status: SessionAttendanceStatus | null | undefined
): SessionAttendanceStatusKey {
  if (status === SessionAttendanceStatus.PRESENT) return 'present'
  if (status === SessionAttendanceStatus.LATE) return 'late'
  if (status === SessionAttendanceStatus.EXCUSED) return 'excused'
  return 'absent'
}

function mapSessionAttendanceStatusToDb(
  status: SessionAttendanceStatusKey | string
): SessionAttendanceStatus {
  const val = String(status || '').toLowerCase()
  if (val === 'present') return SessionAttendanceStatus.PRESENT
  if (val === 'late') return SessionAttendanceStatus.LATE
  if (val === 'excused') return SessionAttendanceStatus.EXCUSED
  return SessionAttendanceStatus.ABSENT
}

function mapAttendanceMethodFromDb(
  method: AttendanceCheckInMethod | null | undefined
): AttendanceMethodKey {
  if (method === AttendanceCheckInMethod.SELF_CHECKIN) return 'self'
  if (method === AttendanceCheckInMethod.FACE_RECOGNITION) {
    return 'face-recognition'
  }
  if (method === AttendanceCheckInMethod.QR_CODE) return 'qr-code'
  return 'manual'
}

function mapAttendanceMethodToDb(
  method: AttendanceMethodKey | string | undefined
): AttendanceCheckInMethod {
  if (method === 'self') return AttendanceCheckInMethod.SELF_CHECKIN
  if (method === 'face-recognition') {
    return AttendanceCheckInMethod.FACE_RECOGNITION
  }
  if (method === 'qr-code') return AttendanceCheckInMethod.QR_CODE
  return AttendanceCheckInMethod.MANUAL_TRAINER
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = String(timeStr || '')
    .split(':')
    .map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return 0
  return h * 60 + m
}

function computeDurationMinutes(startTime: string, endTime: string): number {
  const diff = parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime)
  return diff > 0 ? diff : 0
}

const DEFAULT_GRADE_RULES: GradeRuleItem[] = [
  { grade: 'A', min: 90, max: 100 },
  { grade: 'B+', min: 85, max: 89 },
  { grade: 'B', min: 80, max: 84 },
  { grade: 'C+', min: 75, max: 79 },
  { grade: 'C', min: 70, max: 74 },
  { grade: 'D', min: 60, max: 69 },
  { grade: 'E', min: 0, max: 59 }
]

function parseAssessmentPolicy(
  rawGradeRanges: unknown,
  passingScoreFallback: number
): AssessmentPolicyConfig {
  const defaultPolicy: AssessmentPolicyConfig = {
    passingScore: passingScoreFallback,
    attendanceMinimum: 80,
    theoryWeight: 40,
    practiceWeight: 60,
    gradeRules: DEFAULT_GRADE_RULES
  }

  if (!rawGradeRanges || typeof rawGradeRanges !== 'object') {
    return defaultPolicy
  }

  if (Array.isArray(rawGradeRanges)) {
    const validRules = rawGradeRanges
      .map(item => {
        if (!item || typeof item !== 'object') return null
        const obj = item as Record<string, unknown>
        const grade = String(obj.grade ?? '') as GradeLetterKey
        const min = Number(obj.min)
        const max = Number(obj.max)
        if (!grade || Number.isNaN(min) || Number.isNaN(max)) return null
        return { grade, min, max }
      })
      .filter((r): r is GradeRuleItem => Boolean(r))

    return {
      ...defaultPolicy,
      gradeRules: validRules.length ? validRules : DEFAULT_GRADE_RULES
    }
  }

  const obj = rawGradeRanges as Record<string, unknown>
  const gradeRulesRaw = Array.isArray(obj.gradeRules) ? obj.gradeRules : []
  const validRules = gradeRulesRaw
    .map(item => {
      if (!item || typeof item !== 'object') return null
      const ruleObj = item as Record<string, unknown>
      const grade = String(ruleObj.grade ?? '') as GradeLetterKey
      const min = Number(ruleObj.min)
      const max = Number(ruleObj.max)
      if (!grade || Number.isNaN(min) || Number.isNaN(max)) return null
      return { grade, min, max }
    })
    .filter((r): r is GradeRuleItem => Boolean(r))

  return {
    passingScore:
      typeof obj.passingScore === 'number' && Number.isFinite(obj.passingScore)
        ? obj.passingScore
        : passingScoreFallback,
    attendanceMinimum:
      typeof obj.attendanceMinimum === 'number' &&
      Number.isFinite(obj.attendanceMinimum)
        ? obj.attendanceMinimum
        : 80,
    theoryWeight:
      typeof obj.theoryWeight === 'number' && Number.isFinite(obj.theoryWeight)
        ? obj.theoryWeight
        : 40,
    practiceWeight:
      typeof obj.practiceWeight === 'number' &&
      Number.isFinite(obj.practiceWeight)
        ? obj.practiceWeight
        : 60,
    gradeRules: validRules.length ? validRules : DEFAULT_GRADE_RULES
  }
}

function resolveGradeLetter(
  score: number | null,
  rules: GradeRuleItem[]
): string | null {
  if (score === null) return null
  const found = rules.find(rule => score >= rule.min && score <= rule.max)
  return found?.grade ?? null
}

function mapSessionStatusFromDb(
  raw: string | null | undefined
): PostTrainingSessionStatus {
  const val = String(raw || '').toUpperCase()
  if (val === 'OPEN') return 'open'
  if (val === 'CLOSED') return 'closed'
  return 'scheduled'
}

function mapSessionStatusToDb(
  status: PostTrainingSessionStatus
): 'DRAFT' | 'OPEN' | 'CLOSED' {
  if (status === 'open') return 'OPEN'
  if (status === 'closed') return 'CLOSED'
  return 'DRAFT'
}

function mapActivityCategoryFromDb(
  moduleName: string | null | undefined,
  action: TrainingHistoryAction
): ActivityCategoryKey {
  const mod = String(moduleName || '').toLowerCase()
  if (mod.includes('materi') || mod.includes('material')) return 'material'
  if (mod.includes('jadwal') || mod.includes('schedule')) return 'schedule'
  if (mod.includes('nilai') || mod.includes('assessment')) return 'assessment'
  if (mod.includes('presensi') || mod.includes('attendance')) return 'attendance'
  if (
    mod.includes('sistem') ||
    mod.includes('pengaturan') ||
    mod.includes('system')
  ) {
    return 'system'
  }
  if (
    action === TrainingHistoryAction.SESSION_CREATED ||
    action === TrainingHistoryAction.SESSION_UPDATED
  ) {
    return 'schedule'
  }
  if (action === TrainingHistoryAction.ATTENDANCE_RECORDED) {
    return 'attendance'
  }
  if (action === TrainingHistoryAction.ASSESSMENT_GRADED) {
    return 'assessment'
  }
  return 'training'
}

function mapActivityLevelFromDb(
  action: TrainingHistoryAction,
  meta: Record<string, unknown>
): ActivityLevelKey {
  const explicitLevel = String(meta.level || '').toLowerCase()
  if (
    explicitLevel === 'success' ||
    explicitLevel === 'info' ||
    explicitLevel === 'warning' ||
    explicitLevel === 'error'
  ) {
    return explicitLevel
  }
  if (
    action === TrainingHistoryAction.DELETED ||
    action === TrainingHistoryAction.CERTIFICATE_REVOKED
  ) {
    return 'error'
  }
  if (
    action === TrainingHistoryAction.UPDATED ||
    action === TrainingHistoryAction.STATUS_CHANGED ||
    action === TrainingHistoryAction.SESSION_UPDATED
  ) {
    return 'warning'
  }
  if (
    action === TrainingHistoryAction.CREATED ||
    action === TrainingHistoryAction.PUBLISHED ||
    action === TrainingHistoryAction.CERTIFICATE_ISSUED
  ) {
    return 'success'
  }
  return 'info'
}

/* ============================================================================
   GET DETAIL SERVICE
============================================================================ */

export async function getTrainingDetailService(
  prisma: PrismaClient,
  slugOrId: string
): Promise<TrainingDetailRecord | null> {
  const key = slugOrId?.trim()
  if (!key) return null

  const training = await prisma.training.findFirst({
    where: {
      deletedAt: null,
      OR: [{ slug: key }, { id: key }, { code: key }]
    },
    include: {
      category: { select: { name: true } },
      vendor: {
        select: {
          companyName: true,
          logoUrl: true,
          industrySector: true,
          address: true,
          adminNotes: true
        }
      },
      instructors: {
        orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }],
        include: {
          trainerProfile: {
            include: {
              organization: { select: { name: true } },
              user: {
                select: {
                  fullName: true,
                  profile: { select: { avatarUrl: true } }
                }
              },
              expertises: {
                include: {
                  expertise: { select: { name: true } }
                }
              }
            }
          }
        }
      },
      sessions: {
        orderBy: [{ sessionNumber: 'asc' }, { sessionDate: 'asc' }],
        include: {
          materials: {
            orderBy: [{ order: 'asc' }, { startTime: 'asc' }],
            include: {
              instructor: {
                select: {
                  id: true,
                  user: { select: { fullName: true } }
                }
              }
            }
          },
          attendances: {
            include: {
              recordedBy: {
                select: {
                  fullName: true,
                  profile: { select: { avatarUrl: true } }
                }
              }
            }
          }
        }
      },
      registrations: {
        orderBy: { registeredAt: 'desc' },
        include: {
          reviewedBy: { select: { fullName: true } },
          user: {
            include: {
              profile: true,
              participantProfile: true
            }
          },
          documents: {
            orderBy: { id: 'asc' }
          }
        }
      },
      participants: {
        orderBy: { joinedAt: 'desc' },
        include: {
          user: {
            include: {
              profile: true,
              participantProfile: true
            }
          },
          sessionAttendances: {
            select: { status: true }
          },
          assessments: {
            orderBy: { updatedAt: 'desc' },
            take: 1
          },
          certificates: {
            orderBy: { issuedAt: 'desc' },
            take: 1
          }
        }
      },
      certificates: {
        orderBy: { issuedAt: 'desc' },
        include: {
          participant: {
            include: {
              user: {
                include: {
                  profile: true,
                  participantProfile: true
                }
              }
            }
          }
        }
      },
      ratings: {
        orderBy: { createdAt: 'desc' },
        include: {
          reviewer: {
            include: {
              profile: true,
              participantProfile: true
            }
          }
        }
      },
      postTrainingSessions: {
        orderBy: { createdAt: 'desc' },
        include: {
          responses: true
        }
      },
      histories: {
        orderBy: { changedAt: 'desc' },
        take: 100
      },
      _count: {
        select: {
          assessments: true,
          certificates: true,
          postTrainingSessions: true
        }
      }
    }
  })

  if (!training) return null

  let minStart: string | null = null
  let maxEnd: string | null = null
  for (const s of training.sessions) {
    for (const m of s.materials ?? []) {
      if (m.startTime && (!minStart || m.startTime < minStart)) {
        minStart = m.startTime
      }
      if (m.endTime && (!maxEnd || m.endTime > maxEnd)) {
        maxEnd = m.endTime
      }
    }
  }

  const firstSessionWithLocation = training.sessions.find(s =>
    Boolean(s.location)
  )
  const format = mapFormatKey(training.method)

  const speakers = training.instructors
    .map(inst => {
      const tp = inst.trainerProfile
      if (!tp?.user?.fullName) return null
      const numericRating = tp.rating != null ? Number(tp.rating) : null

      return {
        id: tp.id,
        name: tp.user.fullName,
        avatar: tp.user.profile?.avatarUrl ?? null,
        position:
          tp.position ?? (inst.isLead ? 'Instruktur Utama' : 'Instruktur'),
        organization: tp.organizationName ?? tp.organization?.name ?? null,
        bio: tp.bio ?? null,
        rating:
          numericRating != null && Number.isFinite(numericRating)
            ? numericRating
            : null,
        reviewCount: tp.totalReviews ?? 0,
        expertise: (tp.expertises ?? [])
          .map(e => e.expertise?.name)
          .filter((n): n is string => Boolean(n)),
        role: inst.roleNote ?? String(inst.role),
        isLead: Boolean(inst.isLead),
        isHead: Boolean(inst.isLead)
      }
    })
    .filter((s): s is NonNullable<typeof s> => Boolean(s))

  const competencies = parseStringArray(training.competencies)
  const tags = parseStringArray(training.tags)
  const skills = competencies.length > 0 ? competencies : tags
  const outcomes = parseStringArray(training.benefits)
  const requirements = parseStringArray(training.requirements)
  const materialsCount = training.sessions.reduce(
    (sum, s) => sum + (s.materials?.length ?? 0),
    0
  )

  const advantages =
    outcomes.length > 0
      ? outcomes.slice(0, 3).map((benefit, idx) => ({
        icon:
          idx === 0
            ? 'tabler-tool'
            : idx === 1
              ? 'tabler-message-circle'
              : 'tabler-file-check',
        title: benefit,
        description:
          training.shortDescription ||
          'Disusun untuk mendukung penerapan kompetensi secara langsung.'
      }))
      : [
        {
          icon: 'tabler-tool',
          title: 'Latihan langsung',
          description:
            'Peserta menerapkan materi melalui studi kasus dan praktik terarah.'
        },
        {
          icon: 'tabler-message-circle',
          title: 'Diskusi bersama instruktur',
          description:
            'Peserta dapat membahas tantangan yang dihadapi bersama instruktur.'
        },
        {
          icon: 'tabler-file-check',
          title: 'Hasil yang bisa diterapkan',
          description:
            'Peserta menyusun rencana aksi yang relevan dengan kebutuhan usaha.'
        }
      ]

  const regByUserId = new Map(training.registrations.map(r => [r.userId, r]))

  const applicants: ApplicantRecord[] = training.registrations.map(reg => {
    const u = reg.user
    const prof = u.profile
    const partProf = u.participantProfile

    const docs: ApplicantDocument[] =
      reg.documents.length > 0
        ? reg.documents.map(d => ({
          id: d.id,
          name: d.documentName,
          description: d.verificationNotes ?? 'Dokumen persyaratan pendaftaran',
          fileName: d.fileName || d.fileUrl.split('/').pop() || d.fileUrl,
          status: mapDbDocStatus(d.verificationStatus)
        }))
        : [
          {
            id: `${reg.id}-ktp`,
            name: 'Kartu Tanda Penduduk',
            description: 'Validasi identitas dan data kependudukan',
            fileName: 'Belum diunggah',
            status: 'missing'
          }
        ]

    return {
      id: reg.registrationCode || reg.id,
      avatar: prof?.avatarUrl ?? '',
      name: u.fullName,
      nik: prof?.nik ?? '-',
      birthPlace: prof?.birthPlace ?? '-',
      birthDate: prof?.birthDate
        ? prof.birthDate.toISOString().slice(0, 10)
        : '',
      gender: prof?.gender ?? '-',
      email: u.email ?? '-',
      phone: prof?.phone ?? '-',
      address: prof?.address ?? '-',
      education: partProf?.education ?? '-',
      employmentStatus: partProf?.companyName ? 'Karyawan' : 'Wirausaha',
      occupation: partProf?.occupation ?? partProf?.position ?? '-',
      organization:
        partProf?.businessName ??
        partProf?.companyName ??
        partProf?.institution ??
        '-',
      motivation: partProf?.motivation ?? '-',
      goals: partProf?.purpose ?? reg.adminNotes ?? '-',
      registeredAt: reg.registeredAt.toISOString().slice(0, 10),
      status: mapDbRegStatus(reg.registrationStatus),
      reviewer: reg.reviewedByName ?? reg.reviewedBy?.fullName ?? '',
      reviewedAt: reg.reviewedAt ? reg.reviewedAt.toISOString().slice(0, 10) : '',
      decisionNote: reg.rejectionReason ?? reg.adminNotes ?? '',
      documents: docs
    }
  })

  const mapParticipantToRecord = (
    p: (typeof training.participants)[number]
  ): ParticipantRecord => {
    const u = p.user
    const prof = u.profile
    const partProf = u.participantProfile
    const linkedReg = regByUserId.get(p.userId)

    return {
      id: p.id,
      applicantId: linkedReg?.registrationCode || linkedReg?.id || p.id,
      avatar: prof?.avatarUrl ?? '',
      name: u.fullName,
      email: u.email ?? '-',
      phone: prof?.phone ?? '-',
      occupation: partProf?.occupation ?? partProf?.position ?? '-',
      organization:
        partProf?.businessName ??
        partProf?.companyName ??
        partProf?.institution ??
        '-',
      approvedAt: (linkedReg?.reviewedAt ?? p.joinedAt)
        .toISOString()
        .slice(0, 10),
      reviewer:
        linkedReg?.reviewedByName ??
        linkedReg?.reviewedBy?.fullName ??
        'Administrator',
      attendance: mapDbParticipantToAttendance(
        p.attendanceStatus,
        p.sessionAttendances
      )
    }
  }

  const participants: ParticipantRecord[] = training.participants
    .filter(p => p.attendanceStatus !== ParticipantAttendanceStatus.CANCELLED)
    .map(mapParticipantToRecord)

  const removedParticipants: ParticipantRecord[] = training.participants
    .filter(p => p.attendanceStatus === ParticipantAttendanceStatus.CANCELLED)
    .map(mapParticipantToRecord)

  const evaluations: EvaluationRecordItem[] = (training.ratings ?? []).map(
    rt => {
      const source: EvaluationReviewSource =
        rt.evaluatorSource === 'PARTICIPANT' ? 'participant' : 'internal'
      const prof = rt.reviewer?.profile
      const partProf = rt.reviewer?.participantProfile
      const score = Number(rt.rating ?? 0)

      return {
        id: rt.id,
        source,
        name: rt.reviewer?.fullName ?? 'Anonim',
        institution:
          partProf?.businessName ??
          partProf?.companyName ??
          partProf?.institution ??
          (source === 'internal' ? 'Penyelenggara' : 'Peserta'),
        avatar: prof?.avatarUrl ?? '',
        submittedAt: rt.createdAt.toISOString().slice(0, 10),
        overall: score,
        material: score,
        facility: score,
        organization: score,
        relevance: score,
        comment: rt.comment ?? '',
        status: score > 0 ? 'submitted' : 'pending'
      }
    }
  )

  const submittedReviewerIds = new Set(
    (training.ratings ?? [])
      .filter(rt => rt.reviewerId && Number(rt.rating ?? 0) > 0)
      .map(rt => rt.reviewerId as string)
  )

  const employees = await prisma.employee.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { fullName: 'asc' },
    take: 20
  })

  const certificateIssuers: CertificateIssuerItem[] = employees.map(emp => ({
    id: emp.id,
    name: emp.fullName,
    position: emp.position ?? emp.workUnit ?? 'Pejabat Penyelenggara',
    avatarUrl: emp.avatarUrl ?? ''
  }))

  const certificateByParticipantId = new Map(
    (training.certificates ?? []).map(c => [c.participantId, c])
  )

  const passingScore = training.passingScore ?? 75
  const assessmentPolicy = parseAssessmentPolicy(
    training.gradeRanges,
    passingScore
  )

  const leadSpeakerName =
    speakers.find(s => s.isLead)?.name ?? speakers[0]?.name ?? 'Tim Instruktur'

  const sessions: SessionRecord[] = training.sessions.map(s => {
    const mats = s.materials ?? []
    let sesStart: string | null = null
    let sesEnd: string | null = null
    let firstInstName = ''

    const mappedMaterials: SessionMaterialRecord[] = mats.map(m => {
      const mStart = (m.startTime || '').trim() || '08:00'
      const mEnd = (m.endTime || '').trim() || '10:00'
      if (!sesStart || mStart < sesStart) sesStart = mStart
      if (!sesEnd || mEnd > sesEnd) sesEnd = mEnd
      const instDisplay =
        m.instructor?.user?.fullName || m.instructorName || ''
      if (!firstInstName && instDisplay) {
        firstInstName = instDisplay
      }
      return {
        id: m.id,
        title: m.title,
        description: m.description ?? '',
        instructorName: instDisplay,
        instructorId: m.instructorId ?? null,
        startTime: mStart,
        endTime: mEnd,
        durationMinutes:
          m.durationMinutes > 0
            ? m.durationMinutes
            : computeDurationMinutes(mStart, mEnd)
      }
    })

    const resolvedStart = sesStart || minStart || '08:00'
    let resolvedEnd = sesEnd || maxEnd || '16:00'
    if (resolvedEnd <= resolvedStart) {
      resolvedEnd = resolvedStart < '16:00' ? '16:00' : '20:00'
    }

    return {
      id: s.id,
      sessionNumber: s.sessionNumber,
      title: s.title,
      description: s.description ?? '',
      date: s.sessionDate ? s.sessionDate.toISOString().slice(0, 10) : '',
      startTime: resolvedStart,
      endTime: resolvedEnd,
      location:
        s.location ??
        (format === 'online'
          ? 'Daring / Online'
          : training.vendor?.companyName ?? 'Lokasi belum ditentukan'),
      instructor: firstInstName || leadSpeakerName,
      status: mapTrainingSessionStatusFromDb(s.status),
      materials: mappedMaterials
    }
  })

  const sessionStats = {
    total: sessions.length,
    completed: sessions.filter(s => s.status === 'completed').length,
    ongoing: sessions.filter(s => s.status === 'ongoing').length,
    scheduled: sessions.filter(s => s.status === 'scheduled').length,
    cancelled: sessions.filter(s => s.status === 'cancelled').length
  }
  const activeSessionTotal = Math.max(
    0,
    sessionStats.total - sessionStats.cancelled
  )
  const sessionProgress = {
    ...sessionStats,
    percent:
      activeSessionTotal > 0
        ? Math.min(
            100,
            Math.round(
              ((sessionStats.completed + sessionStats.ongoing * 0.5) /
                activeSessionTotal) *
                100
            )
          )
        : 0
  }

  const attendanceRecords: AttendanceRecordItem[] = []
  for (const s of training.sessions) {
    const attByPart = new Map(
      (s.attendances ?? []).map(a => [a.participantId, a])
    )
    for (const p of training.participants) {
      const att = attByPart.get(p.id)
      const u = p.user
      const prof = u.profile
      const partProf = u.participantProfile
      const checkInStr = att?.checkInAt
        ? new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          }).format(att.checkInAt)
        : null

      attendanceRecords.push({
        id: att?.id ?? `ATT-${s.id}-${p.id}`,
        sessionId: s.id,
        participantId: p.id,
        avatar: prof?.avatarUrl ?? '',
        name: u.fullName,
        email: u.email ?? '-',
        institution:
          partProf?.businessName ??
          partProf?.companyName ??
          partProf?.institution ??
          '-',
        status: mapSessionAttendanceStatusFromDb(att?.status),
        method: mapAttendanceMethodFromDb(att?.method),
        checkIn: checkInStr,
        recordedBy: {
          name: att?.recordedBy?.fullName ?? 'Sistem Presensi',
          role: 'Admin',
          avatar: att?.recordedBy?.profile?.avatarUrl ?? ''
        },
        recordedAt: (att?.updatedAt ?? s.updatedAt).toISOString(),
        excuseReason:
          att?.status === SessionAttendanceStatus.EXCUSED
            ? (att.notes ?? '')
            : '',
        attachment: null,
        excuseVerified: Boolean(
          att?.status === SessionAttendanceStatus.EXCUSED &&
            att?.notes?.includes('[VERIFIED]')
        ),
        excuseVerifiedBy: null,
        excuseVerifiedAt: null,
        notes: att?.notes?.replace('[VERIFIED]', '').trim() ?? '',
        auditLogs: []
      })
    }
  }

  const totalActiveSessionsForAtt = Math.max(1, activeSessionTotal)
  const assessmentRecords: AssessmentRecordItem[] = training.participants.map(
    p => {
      const u = p.user
      const prof = u.profile
      const partProf = u.participantProfile
      const latestAssessment = p.assessments?.[0]
      const presentCount = (p.sessionAttendances ?? []).filter(
        a =>
          a.status === SessionAttendanceStatus.PRESENT ||
          a.status === SessionAttendanceStatus.LATE
      ).length
      const calculatedAttPct =
        training.sessions.length > 0
          ? Math.min(
              100,
              Math.round((presentCount / totalActiveSessionsForAtt) * 100)
            )
          : p.attendanceStatus === ParticipantAttendanceStatus.ATTENDED ||
              p.attendanceStatus === ParticipantAttendanceStatus.COMPLETED
            ? 100
            : 0

      const theoryScore =
        latestAssessment?.taskScore != null
          ? Number(latestAssessment.taskScore)
          : latestAssessment?.examScore != null
            ? Number(latestAssessment.examScore)
            : null
      const practiceScore =
        latestAssessment?.practiceScore != null
          ? Number(latestAssessment.practiceScore)
          : null
      const finalScore =
        latestAssessment?.finalScore != null
          ? Number(latestAssessment.finalScore)
          : null
      const attendance =
        latestAssessment?.attendanceScore != null
          ? Number(latestAssessment.attendanceScore)
          : calculatedAttPct

      let status: AssessmentStatusKey = 'incomplete'
      if (finalScore !== null) {
        status =
          latestAssessment?.isPassed ||
          (finalScore >= assessmentPolicy.passingScore &&
            attendance >= assessmentPolicy.attendanceMinimum)
            ? 'passed'
            : 'failed'
      }

      return {
        id: p.id,
        avatar: prof?.avatarUrl ?? '',
        name: u.fullName,
        email: u.email ?? '-',
        institution:
          partProf?.businessName ??
          partProf?.companyName ??
          partProf?.institution ??
          '-',
        attendance,
        theoryScore,
        practiceScore,
        finalScore,
        manualStatus: 'auto',
        status,
        updatedAt: (latestAssessment?.updatedAt ?? p.joinedAt).toISOString(),
        correctionReason: latestAssessment?.feedback ?? '',
        history: []
      }
    }
  )

  const certificateParticipants: CertificateParticipantItem[] =
    training.participants.map(p => {
      const u = p.user
      const prof = u.profile
      const partProf = u.participantProfile
      const cert = certificateByParticipantId.get(p.id) ?? p.certificates?.[0]
      const latestAssessment = p.assessments?.[0]
      const finalScore =
        latestAssessment?.finalScore != null
          ? Number(latestAssessment.finalScore)
          : null
      const evalSubmitted = submittedReviewerIds.has(p.userId)
      const isIssued = Boolean(
        cert?.certificateNumber && cert?.status === 'ISSUED' && !cert?.revokedAt
      )
      const isEligible =
        finalScore !== null &&
        finalScore >= assessmentPolicy.passingScore &&
        !isIssued

      const status: CertificateStatusKey = isIssued
        ? 'issued'
        : isEligible
          ? 'ready'
          : 'incomplete'

      const certMeta = parseJsonObject(cert?.metadata)

      return {
        id: p.id,
        name: u.fullName,
        email: u.email ?? '-',
        phone: prof?.phone ?? '-',
        institution:
          partProf?.businessName ??
          partProf?.companyName ??
          partProf?.institution ??
          '-',
        avatarUrl: prof?.avatarUrl ?? '',
        finalScore,
        evaluationSubmitted: evalSubmitted,
        reviewSubmitted: evalSubmitted,
        status,
        certificateNumber: isIssued ? (cert?.certificateNumber ?? '') : '',
        issuedAt:
          isIssued && cert?.issuedAt ? cert.issuedAt.toISOString() : null,
        notes:
          latestAssessment?.feedback ??
          (typeof certMeta.notes === 'string' ? certMeta.notes : '')
      }
    })

  const postTrainingParticipants: PostTrainingParticipantItem[] =
    training.participants.map(p => {
      const u = p.user
      const prof = u.profile
      return {
        id: p.id,
        avatar: prof?.avatarUrl ?? '',
        name: u.fullName,
        email: u.email ?? '-',
        phone: prof?.phone ?? '-',
        training: training.title,
        completedAt: training.endDate
          ? training.endDate.toISOString().slice(0, 10)
          : p.joinedAt.toISOString().slice(0, 10)
      }
    })

  const postTrainingSessions: PostTrainingSessionItem[] = (
    training.postTrainingSessions ?? []
  ).map(sess => ({
    id: sess.id,
    title: sess.title,
    description: sess.description ?? '',
    startDate: sess.openedAt
      ? sess.openedAt.toISOString().slice(0, 10)
      : sess.createdAt.toISOString().slice(0, 10),
    endDate: sess.closedAt ? sess.closedAt.toISOString().slice(0, 10) : '',
    status: mapSessionStatusFromDb(sess.status),
    createdAt: sess.createdAt.toISOString().slice(0, 10),
    responses: (sess.responses ?? []).map(resp => ({
      participantId: resp.participantId,
      employmentStatus: mapEmploymentFromDb(
        resp.employmentStatus,
        resp.isEmployed
      ),
      jobTitle: resp.jobTitle ?? '',
      company: resp.companyName ?? '',
      employmentType: resp.workSector ?? '',
      jobSearchDuration: resp.workLocation ?? '',
      obstacles: resp.obstacleCategory ? [resp.obstacleCategory] : [],
      otherObstacle: resp.obstacleDescription ?? '',
      notes: resp.additionalNotes ?? '',
      submittedAt: resp.submittedAt
        ? resp.submittedAt.toISOString().slice(0, 10)
        : '',
      needsFollowUp: Boolean(resp.hasObstacle || resp.supportNeeded),
      followUpNote: resp.supportNeeded ?? resp.obstacleDescription ?? ''
    }))
  }))

  const activityLogs: ActivityLogItem[] = (training.histories ?? []).map(h => {
    const prevObj = parseJsonObject(h.previousValue)
    const nextObj = parseJsonObject(h.newValue)
    const metaObj = parseJsonObject(nextObj._meta ?? prevObj._meta)
    const moduleName =
      typeof nextObj._module === 'string'
        ? nextObj._module
        : typeof prevObj._module === 'string'
          ? prevObj._module
          : 'Informasi Pelatihan'

    const explicitChanges = parseChangeArray(nextObj._changes)
    const diffChanges =
      explicitChanges.length > 0
        ? explicitChanges
        : Object.keys({ ...prevObj, ...nextObj })
          .filter(k => !k.startsWith('_'))
          .map(field => ({
            field,
            before:
              prevObj[field] !== undefined && prevObj[field] !== null
                ? String(prevObj[field])
                : '-',
            after:
              nextObj[field] !== undefined && nextObj[field] !== null
                ? String(nextObj[field])
                : '-'
          }))

    return {
      id: h.id,
      action:
        typeof nextObj._action === 'string'
          ? nextObj._action
          : h.description || String(h.action),
      description: h.description || String(h.action),
      category: mapActivityCategoryFromDb(moduleName, h.action),
      level: mapActivityLevelFromDb(h.action, metaObj),
      actor: h.changedByName || 'Administrator',
      role: typeof metaObj.role === 'string' ? metaObj.role : 'Administrator',
      createdAt: h.changedAt.toISOString(),
      ipAddress: typeof metaObj.ipAddress === 'string' ? metaObj.ipAddress : '-',
      module: moduleName,
      changes: diffChanges
    }
  })

  const waitingListCount = training.registrations.filter(
    r => r.registrationStatus === RegistrationStatus.WAITLISTED
  ).length

  return {
    id: training.id,
    slug: training.slug,
    code: training.code,
    title: training.title,
    subtitle:
      training.bannerDescription ??
      training.batchLabel ??
      training.shortDescription,
    category: training.category?.name ?? 'Umum',
    level: mapLevelKey(training.level),
    levelLabel: mapLevelLabel(training.level),
    formatLabel: mapFormatLabel(training.method),
    statusLabel: mapStatusLabel(training.status, training.isPublished),
    shortDescription: training.shortDescription,
    description: training.description ?? training.shortDescription,
    cover: training.coverUrl ?? training.bannerUrl ?? null,
    featured: Boolean(training.isFeatured),
    status: mapUiStatus(training.status, training.isPublished),
    schedule: {
      startDate: training.startDate ? training.startDate.toISOString() : null,
      endDate: training.endDate ? training.endDate.toISOString() : null,
      durationDays: computeDurationDays(training.startDate, training.endDate),
      startTime: minStart ?? '08:00',
      endTime: maxEnd ?? '16:00',
      timezone: 'WITA',
      venue:
        firstSessionWithLocation?.location ??
        (format === 'online'
          ? 'Daring / Online'
          : training.vendor?.companyName ?? 'Belum ditentukan'),
      address: training.vendor?.address ?? null,
      meetingUrl: null,
      format
    },
    registration: {
      openAt: training.registrationStart
        ? training.registrationStart.toISOString()
        : null,
      closeAt: training.registrationEnd
        ? training.registrationEnd.toISOString()
        : null,
      quota: training.quota ?? 0,
      registered: participants.length,
      waitingList: waitingListCount,
      isOpen: Boolean(training.registrationOpen),
      waitingListEnabled: Boolean(training.waitingListEnabled)
    },
    target: {
      audience: training.targetAudience ?? null,
      requirements
    },
    certificate: {
      available: Boolean(training.certificateEnabled),
      issuer: training.certificateNote ?? 'DISKOP Kota Banjarbaru',
      passingScore: assessmentPolicy.passingScore
    },
    assessmentPolicy,
    partner: {
      isCollaborative: Boolean(training.isCollaborative || training.vendorId),
      vendorId: training.vendorId ?? null,
      companyName: training.vendor?.companyName ?? null,
      companyLogo: training.vendor?.logoUrl ?? null,
      companyWebsite: null,
      collaborationType: training.vendor?.industrySector ?? null,
      description:
        training.promotionDescription ?? training.vendor?.adminNotes ?? null
    },
    isPublished: Boolean(training.isPublished),
    isFeatured: Boolean(training.isFeatured),
    sessionProgress,
    sessions,
    attendanceRecords,
    assessmentRecords,
    speakers,
    skills,
    outcomes,
    advantages,
    applicants,
    participants,
    removedParticipants,
    evaluations,
    certificateIssuers,
    certificateParticipants,
    postTrainingParticipants,
    postTrainingSessions,
    activityLogs,
    sessionsCount: training.sessions.length,
    materialsCount,
    assessmentsCount: training._count.assessments ?? 0,
    certificatesCount: training._count.certificates ?? 0,
    postTrainingSessionsCount: training._count.postTrainingSessions ?? 0,
    updatedAt: training.updatedAt.toISOString()
  }
}

/* ============================================================================
   UPDATE DETAIL ACTIONS SERVICE
============================================================================ */

export async function updateTrainingDetailActionService(
  prisma: PrismaClient,
  slugOrId: string,
  input: Record<string, any>
): Promise<TrainingDetailRecord | null> {
  const key = slugOrId?.trim()
  if (!key) {
    throw new TrainingServiceError('Identifier pelatihan tidak valid.', 400)
  }

  const existing = await prisma.training.findFirst({
    where: {
      deletedAt: null,
      OR: [{ slug: key }, { id: key }, { code: key }]
    }
  })

  if (!existing) {
    throw new TrainingServiceError('Data pelatihan tidak ditemukan.', 404)
  }

  const actionType = String(input.action ?? '').trim()
  const actorName = String(input.actorName || 'Administrator').trim()
  const actorId = input.actorId ? String(input.actorId) : existing.updatedById
  const now = new Date()

  // 1. Update status peserta (keikutsertaan)
  if (input.participantId && input.attendance) {
    const participant = await prisma.trainingParticipant.findFirst({
      where: { id: String(input.participantId), trainingId: existing.id }
    })
    if (!participant) {
      throw new TrainingServiceError('Data peserta tidak ditemukan.', 404)
    }

    const nextDbAttendance = mapUiAttendanceToDb(
      input.attendance as AttendanceStatusKey
    )

    await prisma.$transaction(async tx => {
      await tx.trainingParticipant.update({
        where: { id: participant.id },
        data: { attendanceStatus: nextDbAttendance }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.ATTENDANCE_RECORDED,
          previousValue: {
            _module: 'Presensi',
            _action: 'Status keikutsertaan peserta diperbarui',
            attendanceStatus: participant.attendanceStatus
          },
          newValue: {
            _module: 'Presensi',
            _action: 'Status keikutsertaan peserta diperbarui',
            attendanceStatus: nextDbAttendance
          },
          description: `Status keikutsertaan peserta (${participant.id}) diubah menjadi ${input.attendance}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 2. Keputusan seleksi & verifikasi dokumen pendaftar
  if (input.applicantId && input.status) {
    const reg = await prisma.trainingRegistration.findFirst({
      where: {
        trainingId: existing.id,
        OR: [
          { id: String(input.applicantId) },
          { registrationCode: String(input.applicantId) }
        ]
      }
    })
    if (!reg) {
      throw new TrainingServiceError('Data pendaftaran tidak ditemukan.', 404)
    }

    const nextRegStatus = mapUiRegStatusToDb(input.status as ApplicantStatus)
    const reviewerName = String(input.reviewerName || actorName).trim()

    await prisma.$transaction(async tx => {
      if (Array.isArray(input.documents)) {
        for (const doc of input.documents) {
          await tx.registrationDocument.updateMany({
            where: { id: String(doc.id), registrationId: reg.id },
            data: {
              verificationStatus: mapUiDocStatusToDb(
                doc.status as DocumentStatus
              ),
              reviewedAt: now
            }
          })
        }
      }

      await tx.trainingRegistration.update({
        where: { id: reg.id },
        data: {
          registrationStatus: nextRegStatus,
          reviewedAt: now,
          reviewedByName: reviewerName,
          rejectionReason:
            input.status === 'rejected'
              ? String(input.decisionNote || '').trim() || null
              : null,
          adminNotes:
            String(input.decisionNote || '').trim() || reg.adminNotes
        }
      })

      await tx.registrationHistory.create({
        data: {
          registrationId: reg.id,
          action:
            input.status === 'approved'
              ? RegistrationHistoryAction.APPROVED
              : input.status === 'rejected'
                ? RegistrationHistoryAction.REJECTED
                : input.status === 'waiting'
                  ? RegistrationHistoryAction.WAITLISTED
                  : RegistrationHistoryAction.STATUS_CHANGED,
          previousStatus: reg.registrationStatus,
          newStatus: nextRegStatus,
          description: `Keputusan pendaftaran diubah menjadi ${input.status} oleh ${reviewerName}.`,
          notes: String(input.decisionNote || '').trim() || null,
          changedByName: reviewerName
        }
      })

      if (input.status === 'approved') {
        const existingPart = await tx.trainingParticipant.findFirst({
          where: { trainingId: existing.id, userId: reg.userId }
        })
        if (!existingPart) {
          await tx.trainingParticipant.create({
            data: {
              trainingId: existing.id,
              userId: reg.userId,
              attendanceStatus: ParticipantAttendanceStatus.REGISTERED,
              joinedAt: now
            }
          })
        }
      }
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 3. Sertifikat: Terbitkan sertifikat
  if (
    actionType === 'issue_certificates' ||
    Array.isArray(input.issueCertificateParticipantIds)
  ) {
    const targetIds: string[] = Array.isArray(
      input.issueCertificateParticipantIds
    )
      ? input.issueCertificateParticipantIds.map(String)
      : []

    if (targetIds.length === 0) {
      throw new TrainingServiceError(
        'Pilih minimal satu peserta untuk menerbitkan sertifikat.',
        400
      )
    }

    const issuerName = input.issuerName ? String(input.issuerName) : null
    const issuerPosition = input.issuerPosition
      ? String(input.issuerPosition)
      : null

    await prisma.$transaction(async tx => {
      const existingCertCount = await tx.trainingCertificate.count({
        where: { trainingId: existing.id }
      })
      let seq = existingCertCount

      for (const partId of targetIds) {
        const part = await tx.trainingParticipant.findFirst({
          where: { id: partId, trainingId: existing.id },
          include: { assessments: { orderBy: { updatedAt: 'desc' }, take: 1 } }
        })
        if (!part) continue

        seq += 1
        const certNumber = `${existing.code}-${now.getFullYear()}-${String(seq).padStart(3, '0')}`
        const latestAssessment = part.assessments?.[0]

        await tx.trainingCertificate.upsert({
          where: {
            trainingId_participantId: {
              trainingId: existing.id,
              participantId: part.id
            }
          },
          create: {
            trainingId: existing.id,
            participantId: part.id,
            assessmentId: latestAssessment?.id ?? null,
            certificateNumber: certNumber,
            status: 'ISSUED',
            issuedAt: now,
            revokedAt: null,
            issuedById: actorId ?? null,
            metadata: {
              issuerName,
              issuerPosition
            }
          },
          update: {
            certificateNumber: certNumber,
            status: 'ISSUED',
            issuedAt: now,
            revokedAt: null,
            revokedReason: null,
            revokedById: null,
            issuedById: actorId ?? null,
            metadata: {
              issuerName,
              issuerPosition
            }
          }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.CERTIFICATE_ISSUED,
          previousValue: {
            _module: 'Sertifikat',
            _action: 'Penerbitan sertifikat peserta',
            issuedCount: existingCertCount
          },
          newValue: {
            _module: 'Sertifikat',
            _action: 'Penerbitan sertifikat peserta',
            issuedCount: existingCertCount + targetIds.length
          },
          description: `Menerbitkan ${targetIds.length} sertifikat pelatihan oleh ${actorName}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 4. Sertifikat: Batalkan (revoke) sertifikat peserta
  if (
    actionType === 'revoke_certificate' &&
    input.revokeCertificateParticipantId
  ) {
    const partId = String(input.revokeCertificateParticipantId)
    const cert = await prisma.trainingCertificate.findFirst({
      where: { trainingId: existing.id, participantId: partId }
    })

    await prisma.$transaction(async tx => {
      if (cert) {
        await tx.trainingCertificate.update({
          where: { id: cert.id },
          data: {
            status: 'REVOKED',
            revokedAt: now,
            revokedById: actorId ?? null,
            revokedReason:
              String(input.revokedReason || '').trim() ||
              'Dibatalkan oleh administrator'
          }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.CERTIFICATE_REVOKED,
          previousValue: {
            _module: 'Sertifikat',
            _action: 'Pembatalan sertifikat peserta',
            certificateNumber: cert?.certificateNumber ?? '-'
          },
          newValue: {
            _module: 'Sertifikat',
            _action: 'Pembatalan sertifikat peserta',
            certificateNumber: 'DIBATALKAN'
          },
          description: `Membatalkan sertifikat peserta (${partId}) oleh ${actorName}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 5. Sertifikat / Penilaian: Update data & nilai akhir peserta
  if (
    actionType === 'update_certificate_participant' &&
    input.certificateParticipant
  ) {
    const draft = input.certificateParticipant as CertificateParticipantItem
    const part = await prisma.trainingParticipant.findFirst({
      where: { id: String(draft.id), trainingId: existing.id },
      include: {
        user: { include: { profile: true, participantProfile: true } },
        assessments: { orderBy: { updatedAt: 'desc' }, take: 1 }
      }
    })
    if (!part) {
      throw new TrainingServiceError('Data peserta tidak ditemukan.', 404)
    }

    const passingScore = existing.passingScore ?? 75
    const scoreNum = draft.finalScore != null ? Number(draft.finalScore) : null

    await prisma.$transaction(async tx => {
      const latestAssessment = part.assessments?.[0]
      if (latestAssessment) {
        await tx.trainingAssessment.update({
          where: { id: latestAssessment.id },
          data: {
            finalScore: scoreNum,
            isPassed: scoreNum !== null ? scoreNum >= passingScore : false,
            feedback: draft.notes ?? null,
            gradedById: actorId ?? null,
            gradedAt: now
          }
        })
      } else if (scoreNum !== null) {
        await tx.trainingAssessment.create({
          data: {
            trainingId: existing.id,
            participantId: part.id,
            finalScore: scoreNum,
            isPassed: scoreNum >= passingScore,
            status: scoreNum >= passingScore ? 'PASSED' : 'FAILED',
            feedback: draft.notes ?? null,
            gradedById: actorId ?? null,
            gradedAt: now
          }
        })
      }

      if (draft.name?.trim()) {
        await tx.user.update({
          where: { id: part.userId },
          data: {
            fullName: draft.name.trim(),
            email: draft.email?.trim() || part.user.email
          }
        })
      }

      if (part.user.profile) {
        await tx.profile.update({
          where: { id: part.user.profile.id },
          data: {
            phone: draft.phone?.trim() ?? part.user.profile.phone,
            avatarUrl: draft.avatarUrl?.trim() ?? part.user.profile.avatarUrl
          }
        })
      }

      if (part.user.participantProfile && draft.institution?.trim()) {
        await tx.participantProfile.update({
          where: { id: part.user.participantProfile.id },
          data: {
            institution: draft.institution.trim()
          }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.ASSESSMENT_GRADED,
          previousValue: {
            _module: 'Penilaian',
            _action: 'Data & nilai akhir peserta diperbarui',
            finalScore:
              latestAssessment?.finalScore != null
                ? Number(latestAssessment.finalScore)
                : '-'
          },
          newValue: {
            _module: 'Penilaian',
            _action: 'Data & nilai akhir peserta diperbarui',
            finalScore: scoreNum ?? '-'
          },
          description: `Memperbarui data dan nilai akhir peserta ${draft.name} (${part.id}).`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 6. Sertifikat: Hapus peserta dari pelatihan
  if (
    actionType === 'delete_certificate_participant' &&
    input.deleteParticipantId
  ) {
    const partId = String(input.deleteParticipantId)
    const part = await prisma.trainingParticipant.findFirst({
      where: { id: partId, trainingId: existing.id }
    })
    if (!part) {
      throw new TrainingServiceError('Data peserta tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      await tx.trainingCertificate.deleteMany({
        where: { participantId: part.id }
      })
      await tx.trainingParticipant.delete({
        where: { id: part.id }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Sertifikat',
            _action: 'Data peserta dihapus',
            participantId: part.id
          },
          newValue: {
            _module: 'Sertifikat',
            _action: 'Data peserta dihapus',
            participantId: 'DIHAPUS'
          },
          description: `Menghapus data peserta (${part.id}) dari pelatihan oleh ${actorName}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 6b. Peserta: Soft delete peserta terdaftar (khusus Admin)
  if (actionType === 'soft_delete_participant' && input.participantId) {
    await assertActorIsAdmin(prisma, actorId)

    const partId = String(input.participantId)
    const reason =
      typeof input.reason === 'string' && input.reason.trim()
        ? input.reason.trim()
        : null

    const part = await prisma.trainingParticipant.findFirst({
      where: { id: partId, trainingId: existing.id },
      include: { user: { select: { id: true, fullName: true } } }
    })
    if (!part) {
      throw new TrainingServiceError('Data peserta tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      await tx.trainingParticipant.update({
        where: { id: part.id },
        data: { attendanceStatus: ParticipantAttendanceStatus.CANCELLED }
      })

      await tx.trainingRegistration.updateMany({
        where: { trainingId: existing.id, userId: part.userId },
        data: {
          registrationStatus: RegistrationStatus.CANCELLED,
          adminNotes:
            reason || 'Peserta dihapus sementara (soft delete) oleh Administrator'
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Peserta',
            _action: 'Peserta dihapus (soft delete)',
            participantId: part.id,
            attendanceStatus: part.attendanceStatus
          },
          newValue: {
            _module: 'Peserta',
            _action: 'Peserta dihapus (soft delete)',
            participantId: part.id,
            attendanceStatus: ParticipantAttendanceStatus.CANCELLED,
            reason: reason ?? '-'
          },
          description: `Menghapus peserta "${part.user.fullName}" (soft delete) oleh ${actorName}${reason ? ` — Alasan: ${reason}` : ''}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 6c. Peserta: Pulihkan peserta yang telah di-soft delete (khusus Admin)
  if (actionType === 'restore_participant' && input.participantId) {
    await assertActorIsAdmin(prisma, actorId)

    const partId = String(input.participantId)
    const part = await prisma.trainingParticipant.findFirst({
      where: { id: partId, trainingId: existing.id },
      include: { user: { select: { id: true, fullName: true } } }
    })
    if (!part) {
      throw new TrainingServiceError('Data peserta tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      await tx.trainingParticipant.update({
        where: { id: part.id },
        data: { attendanceStatus: ParticipantAttendanceStatus.REGISTERED }
      })

      await tx.trainingRegistration.updateMany({
        where: {
          trainingId: existing.id,
          userId: part.userId,
          registrationStatus: RegistrationStatus.CANCELLED
        },
        data: {
          registrationStatus: RegistrationStatus.APPROVED,
          adminNotes: 'Peserta dipulihkan oleh Administrator'
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Peserta',
            _action: 'Peserta dipulihkan',
            participantId: part.id,
            attendanceStatus: part.attendanceStatus
          },
          newValue: {
            _module: 'Peserta',
            _action: 'Peserta dipulihkan',
            participantId: part.id,
            attendanceStatus: ParticipantAttendanceStatus.REGISTERED
          },
          description: `Memulihkan peserta "${part.user.fullName}" ke daftar peserta aktif oleh ${actorName}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 7. Pasca Pelatihan: Buat sesi monitoring baru
  if (actionType === 'create_post_training_session' && input.session) {
    const sess = input.session as PostTrainingSessionItem
    const dbStatus = mapSessionStatusToDb(sess.status)

    await prisma.$transaction(async tx => {
      const count = await tx.postTrainingSession.count({
        where: { trainingId: existing.id }
      })
      const code = `${existing.code}-MON-${String(count + 1).padStart(2, '0')}-${Date.now().toString().slice(-4)}`

      await tx.postTrainingSession.create({
        data: {
          code,
          trainingId: existing.id,
          title: sess.title.trim(),
          description: sess.description?.trim() || null,
          status: dbStatus,
          openedAt: dbStatus === 'OPEN' ? now : null,
          openedById: dbStatus === 'OPEN' ? (actorId ?? null) : null,
          createdById: actorId ?? null,
          updatedById: actorId ?? null
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Pasca Pelatihan',
            _action: 'Sesi monitoring baru dibuat'
          },
          newValue: {
            _module: 'Pasca Pelatihan',
            _action: 'Sesi monitoring baru dibuat',
            judulSesi: sess.title.trim(),
            status: sess.status
          },
          description: `Membuat sesi monitoring pasca pelatihan "${sess.title.trim()}".`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 8. Pasca Pelatihan: Buka / tutup sesi monitoring
  if (
    actionType === 'toggle_post_training_session' &&
    input.sessionId &&
    input.nextStatus
  ) {
    const sessId = String(input.sessionId)
    const nextStatus = input.nextStatus as PostTrainingSessionStatus
    const dbNextStatus = mapSessionStatusToDb(nextStatus)
    const sess = await prisma.postTrainingSession.findFirst({
      where: { id: sessId, trainingId: existing.id }
    })
    if (!sess) {
      throw new TrainingServiceError('Sesi monitoring tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      await tx.postTrainingSession.update({
        where: { id: sess.id },
        data: {
          status: dbNextStatus,
          openedAt:
            dbNextStatus === 'OPEN' ? (sess.openedAt ?? now) : sess.openedAt,
          openedById:
            dbNextStatus === 'OPEN'
              ? (sess.openedById ?? actorId ?? null)
              : sess.openedById,
          closedAt: dbNextStatus === 'CLOSED' ? now : null,
          closedById: dbNextStatus === 'CLOSED' ? (actorId ?? null) : null,
          updatedById: actorId ?? null
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action:
            dbNextStatus === 'OPEN'
              ? TrainingHistoryAction.POST_TRAINING_OPENED
              : TrainingHistoryAction.POST_TRAINING_CLOSED,
          previousValue: {
            _module: 'Pasca Pelatihan',
            _action: 'Status sesi monitoring diubah',
            status: sess.status
          },
          newValue: {
            _module: 'Pasca Pelatihan',
            _action: 'Status sesi monitoring diubah',
            status: dbNextStatus
          },
          description: `Mengubah status sesi monitoring "${sess.title}" menjadi ${nextStatus}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9. Pasca Pelatihan: Update status & catatan tindak lanjut alumni
  if (
    actionType === 'update_post_training_followup' &&
    input.sessionId &&
    input.participantId
  ) {
    const sessId = String(input.sessionId)
    const partId = String(input.participantId)
    const needsFollowUp = Boolean(input.needsFollowUp)
    const followUpNote = needsFollowUp
      ? String(input.followUpNote || '').trim() || null
      : null

    const existingResp = await prisma.postTrainingResponse.findFirst({
      where: { sessionId: sessId, participantId: partId }
    })

    if (existingResp) {
      await prisma.postTrainingResponse.update({
        where: { id: existingResp.id },
        data: {
          hasObstacle: needsFollowUp,
          supportNeeded: followUpNote
        }
      })
    } else {
      const mappedEmp = mapEmploymentToDb('not_submitted')
      await prisma.postTrainingResponse.create({
        data: {
          sessionId: sessId,
          trainingId: existing.id,
          participantId: partId,
          employmentStatus: mappedEmp.employmentStatus,
          isEmployed: mappedEmp.isEmployed,
          hasObstacle: needsFollowUp,
          supportNeeded: followUpNote
        }
      })
    }

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9A. Jadwal & Sesi: Tambah atau perbarui sesi
  if (actionType === 'save_session' && input.session) {
    const sess = input.session as {
      title?: string
      description?: string
      date?: string
      startTime?: string
      endTime?: string
      location?: string
      instructor?: string
      instructorId?: string | null
      status?: SessionStatusKey
    }
    const editingId = input.editingId ? String(input.editingId) : null
    const title = String(sess.title || '').trim()
    const dateStr = String(sess.date || '').trim()
    const startTime = String(sess.startTime || '08:00').trim()
    const endTime = String(sess.endTime || '12:00').trim()

    if (!title || !dateStr) {
      throw new TrainingServiceError('Judul dan tanggal sesi wajib diisi.', 400)
    }

    const sessionDate = new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`)
    if (Number.isNaN(sessionDate.getTime())) {
      throw new TrainingServiceError('Format tanggal sesi tidak valid.', 400)
    }

    const dbStatus = mapTrainingSessionStatusToDb(sess.status)
    const durationMinutes = computeDurationMinutes(startTime, endTime)
    const instructorName = String(sess.instructor || '').trim() || null

    await prisma.$transaction(async tx => {
      let resolvedInstructorId: string | null = sess.instructorId
        ? String(sess.instructorId)
        : null

      if (!resolvedInstructorId && instructorName) {
        const matchedTrainer = await tx.trainerProfile.findFirst({
          where: {
            user: { fullName: instructorName, deletedAt: null }
          },
          select: { id: true }
        })
        resolvedInstructorId = matchedTrainer?.id ?? null
      }

      if (editingId) {
        const existingSess = await tx.trainingSession.findFirst({
          where: { id: editingId, trainingId: existing.id },
          include: { materials: { orderBy: { order: 'asc' }, take: 1 } }
        })
        if (!existingSess) {
          throw new TrainingServiceError('Sesi pelatihan tidak ditemukan.', 404)
        }

        await tx.trainingSession.update({
          where: { id: existingSess.id },
          data: {
            title,
            description: String(sess.description || '').trim() || null,
            sessionDate,
            location: String(sess.location || '').trim() || null,
            status: dbStatus
          }
        })

        const primaryMaterial = existingSess.materials?.[0]
        if (primaryMaterial) {
          await tx.trainingMaterial.update({
            where: { id: primaryMaterial.id },
            data: {
              title,
              description: String(sess.description || '').trim() || null,
              instructorName,
              instructorId: resolvedInstructorId,
              startTime,
              endTime,
              durationMinutes
            }
          })
        } else {
          await tx.trainingMaterial.create({
            data: {
              sessionId: existingSess.id,
              order: 1,
              type: TrainingMaterialType.TOPIC,
              title,
              description: String(sess.description || '').trim() || null,
              instructorName,
              instructorId: resolvedInstructorId,
              startTime,
              endTime,
              durationMinutes
            }
          })
        }

        await tx.trainingHistory.create({
          data: {
            trainingId: existing.id,
            action: TrainingHistoryAction.SESSION_UPDATED,
            previousValue: {
              _module: 'Jadwal & Sesi',
              _action: 'Sesi pelatihan diperbarui',
              title: existingSess.title,
              status: existingSess.status
            },
            newValue: {
              _module: 'Jadwal & Sesi',
              _action: 'Sesi pelatihan diperbarui',
              title,
              date: dateStr.slice(0, 10),
              startTime,
              endTime,
              status: dbStatus
            },
            description: `Memperbarui sesi "${title}" (${dateStr.slice(0, 10)} ${startTime}–${endTime}).`,
            changedById: actorId ?? null,
            changedByName: actorName
          }
        })
      } else {
        const count = await tx.trainingSession.count({
          where: { trainingId: existing.id }
        })

        const created = await tx.trainingSession.create({
          data: {
            trainingId: existing.id,
            sessionNumber: count + 1,
            title,
            description: String(sess.description || '').trim() || null,
            sessionDate,
            location: String(sess.location || '').trim() || null,
            status: dbStatus
          }
        })

        await tx.trainingMaterial.create({
          data: {
            sessionId: created.id,
            order: 1,
            type: TrainingMaterialType.TOPIC,
            title,
            description: String(sess.description || '').trim() || null,
            instructorName,
            instructorId: resolvedInstructorId,
            startTime,
            endTime,
            durationMinutes
          }
        })

        await tx.trainingHistory.create({
          data: {
            trainingId: existing.id,
            action: TrainingHistoryAction.SESSION_CREATED,
            previousValue: {
              _module: 'Jadwal & Sesi',
              _action: 'Sesi baru ditambahkan'
            },
            newValue: {
              _module: 'Jadwal & Sesi',
              _action: 'Sesi baru ditambahkan',
              title,
              date: dateStr.slice(0, 10),
              startTime,
              endTime
            },
            description: `Menambahkan sesi "${title}" (${dateStr.slice(0, 10)} ${startTime}–${endTime}).`,
            changedById: actorId ?? null,
            changedByName: actorName
          }
        })
      }
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9B. Jadwal & Sesi: Hapus sesi
  if (actionType === 'delete_session' && input.sessionId) {
    const sessId = String(input.sessionId)
    const target = await prisma.trainingSession.findFirst({
      where: { id: sessId, trainingId: existing.id }
    })
    if (!target) {
      throw new TrainingServiceError('Sesi pelatihan tidak ditemukan.', 404)
    }

    await prisma.$transaction(async tx => {
      await tx.trainingSession.delete({ where: { id: target.id } })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.SESSION_UPDATED,
          previousValue: {
            _module: 'Jadwal & Sesi',
            _action: 'Sesi dihapus',
            title: target.title
          },
          newValue: {
            _module: 'Jadwal & Sesi',
            _action: 'Sesi dihapus',
            title: 'DIHAPUS'
          },
          description: `Menghapus sesi "${target.title}" oleh ${actorName}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9C. Jadwal & Sesi: Koreksi jadwal dari tab Presensi
  if (actionType === 'save_session_schedule' && input.sessionId) {
    const sessId = String(input.sessionId)
    const target = await prisma.trainingSession.findFirst({
      where: { id: sessId, trainingId: existing.id },
      include: { materials: { orderBy: { order: 'asc' }, take: 1 } }
    })
    if (!target) {
      throw new TrainingServiceError('Sesi pelatihan tidak ditemukan.', 404)
    }

    const dateStr = String(input.date || '').trim()
    const startTime = String(input.startTime || '08:00').trim()
    const endTime = String(input.endTime || '12:00').trim()
    const location = String(input.location || '').trim() || null
    const reason = String(input.reason || '').trim()
    const sessionDate = new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`)

    await prisma.$transaction(async tx => {
      await tx.trainingSession.update({
        where: { id: target.id },
        data: {
          ...(Number.isNaN(sessionDate.getTime()) ? {} : { sessionDate }),
          location
        }
      })

      if (target.materials?.[0]) {
        await tx.trainingMaterial.update({
          where: { id: target.materials[0].id },
          data: {
            startTime,
            endTime,
            durationMinutes: computeDurationMinutes(startTime, endTime)
          }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.SESSION_UPDATED,
          previousValue: {
            _module: 'Jadwal & Sesi',
            _action: 'Jadwal sesi diperbarui'
          },
          newValue: {
            _module: 'Jadwal & Sesi',
            _action: 'Jadwal sesi diperbarui',
            date: dateStr.slice(0, 10),
            startTime,
            endTime,
            location: location ?? '-'
          },
          description: reason
            ? `Mengubah jadwal sesi "${target.title}": ${reason}`
            : `Mengubah jadwal sesi "${target.title}".`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9D. Keunggulan pelatihan
  if (actionType === 'update_outcomes' || Array.isArray(input.outcomes)) {
    const outcomes = Array.isArray(input.outcomes)
      ? input.outcomes.map(item => String(item).trim()).filter(Boolean)
      : []

    await prisma.$transaction(async tx => {
      await tx.training.update({
        where: { id: existing.id },
        data: {
          benefits: outcomes,
          updatedById: actorId ?? existing.updatedById
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Pelatihan',
            _action: 'Keunggulan pelatihan diperbarui'
          },
          newValue: {
            _module: 'Pelatihan',
            _action: 'Keunggulan pelatihan diperbarui',
            totalOutcomes: outcomes.length
          },
          description: `Memperbarui ${outcomes.length} poin keunggulan pelatihan.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9E. Instruktur dari DB (TrainerProfile) + Head Instruktur
  if (
    actionType === 'update_instructors' ||
    actionType === 'save_instructors' ||
    Array.isArray(input.speakerIds)
  ) {
    const speakerIds = Array.isArray(input.speakerIds)
      ? Array.from(new Set(input.speakerIds.map(String).filter(Boolean)))
      : []
    const headId = input.headInstructorId
      ? String(input.headInstructorId)
      : speakerIds[0] || null

    if (speakerIds.length > 0) {
      const validTrainers = await prisma.trainerProfile.findMany({
        where: { id: { in: speakerIds }, user: { deletedAt: null } },
        select: { id: true }
      })
      const validSet = new Set(validTrainers.map(t => t.id))
      const invalidIds = speakerIds.filter(id => !validSet.has(id))
      if (invalidIds.length > 0) {
        throw new TrainingServiceError(
          'Sebagian data instruktur tidak ditemukan di database pelatih.',
          400
        )
      }
    }

    await prisma.$transaction(async tx => {
      await tx.trainingInstructor.deleteMany({
        where: { trainingId: existing.id }
      })

      if (speakerIds.length > 0) {
        const effectiveHead =
          headId && speakerIds.includes(headId) ? headId : speakerIds[0]
        await tx.trainingInstructor.createMany({
          data: speakerIds.map(tpId => {
            const isLead = tpId === effectiveHead
            return {
              trainingId: existing.id,
              trainerProfileId: tpId,
              role: isLead
                ? TrainingInstructorRole.HEAD
                : TrainingInstructorRole.INSTRUCTOR,
              isLead,
              roleNote: isLead ? 'Head Instruktur' : 'Instruktur',
              assignedById: actorId ?? null
            }
          })
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Pelatihan',
            _action: 'Tim instruktur diperbarui'
          },
          newValue: {
            _module: 'Pelatihan',
            _action: 'Tim instruktur diperbarui',
            totalInstructors: speakerIds.length
          },
          description: `Memperbarui daftar instruktur (${speakerIds.length} instruktur dari database).`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  if (actionType === 'assign_head_instructor' && input.instructorId) {
    const targetTpId = String(input.instructorId)
    const link = await prisma.trainingInstructor.findFirst({
      where: { trainingId: existing.id, trainerProfileId: targetTpId },
      include: {
        trainerProfile: { include: { user: { select: { fullName: true } } } }
      }
    })
    if (!link) {
      throw new TrainingServiceError(
        'Instruktur tidak ditemukan pada pelatihan ini.',
        404
      )
    }

    await prisma.$transaction(async tx => {
      await tx.trainingInstructor.updateMany({
        where: { trainingId: existing.id },
        data: {
          isLead: false,
          role: TrainingInstructorRole.INSTRUCTOR,
          roleNote: 'Instruktur'
        }
      })

      await tx.trainingInstructor.update({
        where: { id: link.id },
        data: {
          isLead: true,
          role: TrainingInstructorRole.HEAD,
          roleNote: 'Head Instruktur'
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Pelatihan',
            _action: 'Head Instruktur diubah'
          },
          newValue: {
            _module: 'Pelatihan',
            _action: 'Head Instruktur diubah',
            headInstructor: link.trainerProfile.user.fullName
          },
          description: `Menetapkan ${link.trainerProfile.user.fullName} sebagai Head Instruktur.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  if (actionType === 'remove_instructor' && input.instructorId) {
    const targetTpId = String(input.instructorId)
    const links = await prisma.trainingInstructor.findMany({
      where: { trainingId: existing.id },
      orderBy: [{ isLead: 'desc' }, { assignedAt: 'asc' }]
    })
    const target = links.find(l => l.trainerProfileId === targetTpId)
    if (!target) {
      throw new TrainingServiceError(
        'Instruktur tidak ditemukan pada pelatihan ini.',
        404
      )
    }
    if (target.isLead && links.length > 1) {
      throw new TrainingServiceError(
        'Tetapkan instruktur lain sebagai Head Instruktur terlebih dahulu sebelum menghapus Head Instruktur.',
        400
      )
    }

    await prisma.$transaction(async tx => {
      await tx.trainingInstructor.delete({ where: { id: target.id } })
      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Pelatihan',
            _action: 'Instruktur dihapus dari pelatihan'
          },
          newValue: {
            _module: 'Pelatihan',
            _action: 'Instruktur dihapus dari pelatihan'
          },
          description: `Menghapus 1 instruktur dari pelatihan oleh ${actorName}.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9F. Materi pelatihan
  if (actionType === 'update_materials' || Array.isArray(input.materials)) {
    const materials = Array.isArray(input.materials) ? input.materials : []

    await prisma.$transaction(async tx => {
      let defaultSession = await tx.trainingSession.findFirst({
        where: { trainingId: existing.id },
        orderBy: [{ sessionNumber: 'asc' }, { sessionDate: 'asc' }]
      })

      if (!defaultSession) {
        defaultSession = await tx.trainingSession.create({
          data: {
            trainingId: existing.id,
            sessionNumber: 1,
            title: `${existing.title} — Sesi 1`,
            sessionDate: existing.startDate ?? now,
            status: 'SCHEDULED'
          }
        })
      }

      const validSessions = await tx.trainingSession.findMany({
        where: { trainingId: existing.id },
        select: { id: true }
      })
      const validSessionSet = new Set(validSessions.map(s => s.id))

      await tx.trainingMaterial.deleteMany({
        where: { session: { trainingId: existing.id } }
      })

      for (let i = 0; i < materials.length; i++) {
        const m = materials[i] as Record<string, unknown>
        const mTitle = String(m.title ?? '').trim()
        if (!mTitle) continue
        const targetSessionId =
          typeof m.sessionId === 'string' && validSessionSet.has(m.sessionId)
            ? m.sessionId
            : defaultSession.id
        const startTime = String(m.startTime || '08:00').trim()
        const endTime = String(m.endTime || '10:00').trim()

        await tx.trainingMaterial.create({
          data: {
            sessionId: targetSessionId,
            order: i + 1,
            type: TrainingMaterialType.TOPIC,
            title: mTitle,
            description: String(m.description || '').trim() || null,
            instructorName: String(m.instructorName || '').trim() || null,
            instructorId:
              typeof m.instructorId === 'string' && m.instructorId
                ? m.instructorId
                : null,
            startTime,
            endTime,
            durationMinutes: computeDurationMinutes(startTime, endTime)
          }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Materi',
            _action: 'Materi pelatihan diperbarui'
          },
          newValue: {
            _module: 'Materi',
            _action: 'Materi pelatihan diperbarui',
            totalMaterials: materials.length
          },
          description: `Memperbarui ${materials.length} rincian materi pelatihan.`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9G. Pengaturan Sertifikat
  if (actionType === 'update_certificate_settings' || input.certificate) {
    const certCfg = (input.certificate ?? {}) as {
      available?: boolean
      issuer?: string | null
      passingScore?: number
    }
    const nextEnabled =
      typeof certCfg.available === 'boolean'
        ? certCfg.available
        : existing.certificateEnabled
    const nextIssuer =
      certCfg.issuer !== undefined
        ? String(certCfg.issuer || '').trim() || null
        : existing.certificateNote
    const nextPassing =
      typeof certCfg.passingScore === 'number' &&
      Number.isFinite(certCfg.passingScore)
        ? Math.min(100, Math.max(0, Math.round(certCfg.passingScore)))
        : existing.passingScore

    await prisma.$transaction(async tx => {
      await tx.training.update({
        where: { id: existing.id },
        data: {
          certificateEnabled: nextEnabled,
          certificateNote: nextIssuer,
          passingScore: nextPassing,
          updatedById: actorId ?? existing.updatedById
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Sertifikat',
            _action: 'Pengaturan sertifikat diperbarui'
          },
          newValue: {
            _module: 'Sertifikat',
            _action: 'Pengaturan sertifikat diperbarui',
            available: nextEnabled,
            passingScore: nextPassing
          },
          description: `Memperbarui pengaturan sertifikat (tersedia: ${nextEnabled ? 'Ya' : 'Tidak'}, skor minimum: ${nextPassing}).`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9H. Pengaturan Mitra
  if (actionType === 'update_partner' || input.partner) {
    const partnerCfg = (input.partner ?? {}) as {
      isCollaborative?: boolean
      vendorId?: number | null
      description?: string | null
    }
    const nextCollaborative = Boolean(partnerCfg.isCollaborative)
    const nextVendorId =
      nextCollaborative && partnerCfg.vendorId
        ? Number(partnerCfg.vendorId)
        : null

    await prisma.$transaction(async tx => {
      await tx.training.update({
        where: { id: existing.id },
        data: {
          isCollaborative: nextCollaborative,
          vendorId:
            nextVendorId && Number.isFinite(nextVendorId) ? nextVendorId : null,
          promotionDescription: nextCollaborative
            ? String(partnerCfg.description || '').trim() ||
              existing.promotionDescription
            : existing.promotionDescription,
          updatedById: actorId ?? existing.updatedById
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Pelatihan',
            _action: 'Mitra pelatihan diperbarui'
          },
          newValue: {
            _module: 'Pelatihan',
            _action: 'Mitra pelatihan diperbarui',
            isCollaborative: nextCollaborative,
            vendorId: nextVendorId
          },
          description: nextCollaborative
            ? 'Memperbarui informasi mitra kerja sama pelatihan.'
            : 'Menonaktifkan kolaborasi mitra pada pelatihan ini.',
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9I. Penilaian: Simpan nilai peserta & kebijakan penilaian
  if (actionType === 'save_assessment_record' && input.record) {
    const rec = input.record as AssessmentRecordItem
    const part = await prisma.trainingParticipant.findFirst({
      where: { id: String(rec.id), trainingId: existing.id }
    })
    if (!part) {
      throw new TrainingServiceError('Data peserta tidak ditemukan.', 404)
    }

    const policy = parseAssessmentPolicy(
      existing.gradeRanges,
      existing.passingScore ?? 75
    )
    const finalScore = rec.finalScore != null ? Number(rec.finalScore) : null
    const theoryScore = rec.theoryScore != null ? Number(rec.theoryScore) : null
    const practiceScore =
      rec.practiceScore != null ? Number(rec.practiceScore) : null
    const attendanceScore =
      rec.attendance != null ? Number(rec.attendance) : null
    const isPassed = rec.status === 'passed'
    const gradeLabel = resolveGradeLetter(finalScore, policy.gradeRules)

    await prisma.$transaction(async tx => {
      await tx.trainingAssessment.upsert({
        where: {
          trainingId_participantId: {
            trainingId: existing.id,
            participantId: part.id
          }
        },
        create: {
          trainingId: existing.id,
          participantId: part.id,
          attendanceScore,
          taskScore: theoryScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status:
            rec.status === 'passed'
              ? AssessmentStatus.PASSED
              : rec.status === 'failed'
                ? AssessmentStatus.FAILED
                : AssessmentStatus.DRAFT,
          feedback: rec.correctionReason?.trim() || null,
          gradedById: actorId ?? null,
          gradedAt: now
        },
        update: {
          attendanceScore,
          taskScore: theoryScore,
          practiceScore,
          finalScore,
          gradeLabel,
          isPassed,
          status:
            rec.status === 'passed'
              ? AssessmentStatus.PASSED
              : rec.status === 'failed'
                ? AssessmentStatus.FAILED
                : AssessmentStatus.DRAFT,
          feedback: rec.correctionReason?.trim() || null,
          gradedById: actorId ?? null,
          gradedAt: now
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.ASSESSMENT_GRADED,
          previousValue: {
            _module: 'Penilaian',
            _action: 'Nilai peserta diperbarui'
          },
          newValue: {
            _module: 'Penilaian',
            _action: 'Nilai peserta diperbarui',
            finalScore: finalScore ?? '-',
            status: rec.status
          },
          description: `Memperbarui penilaian peserta ${rec.name} (akhir: ${finalScore ?? '-'}, status: ${rec.status}).`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  if (actionType === 'save_assessment_policy' && input.policy) {
    const nextPolicy = input.policy as AssessmentPolicyConfig
    const nextPassing = Math.min(
      100,
      Math.max(0, Math.round(Number(nextPolicy.passingScore) || 75))
    )

    await prisma.$transaction(async tx => {
      await tx.training.update({
        where: { id: existing.id },
        data: {
          passingScore: nextPassing,
          gradeRanges: nextPolicy as unknown as any,
          updatedById: actorId ?? existing.updatedById
        }
      })

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.UPDATED,
          previousValue: {
            _module: 'Penilaian',
            _action: 'Kebijakan penilaian diperbarui'
          },
          newValue: {
            _module: 'Penilaian',
            _action: 'Kebijakan penilaian diperbarui',
            passingScore: nextPassing,
            attendanceMinimum: nextPolicy.attendanceMinimum
          },
          description: `Memperbarui kebijakan kelulusan (SKM: ${nextPassing}, min. hadir: ${nextPolicy.attendanceMinimum}%).`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 9J. Presensi Sesi: Koreksi & verifikasi izin
  if (
    (actionType === 'save_attendance_correction' ||
      actionType === 'toggle_excuse_verification') &&
    input.record
  ) {
    const rec = input.record as AttendanceRecordItem
    const sess = await prisma.trainingSession.findFirst({
      where: { id: String(rec.sessionId), trainingId: existing.id }
    })
    const part = await prisma.trainingParticipant.findFirst({
      where: { id: String(rec.participantId), trainingId: existing.id }
    })
    if (!sess || !part) {
      throw new TrainingServiceError(
        'Data sesi atau peserta presensi tidak ditemukan.',
        404
      )
    }

    const dbAttStatus = mapSessionAttendanceStatusToDb(rec.status)
    const dbMethod = mapAttendanceMethodToDb(rec.method)
    const notesText =
      rec.status === 'excused'
        ? `${rec.excuseVerified ? '[VERIFIED] ' : ''}${rec.excuseReason || rec.notes || ''}`.trim()
        : (rec.notes || '').trim()

    let checkInAt: Date | null = null
    if (
      (rec.status === 'present' || rec.status === 'late') &&
      rec.checkIn &&
      /^\d{2}:\d{2}/.test(rec.checkIn)
    ) {
      const baseDate = sess.sessionDate.toISOString().slice(0, 10)
      const parsedCheckIn = new Date(`${baseDate}T${rec.checkIn.slice(0, 5)}:00`)
      if (!Number.isNaN(parsedCheckIn.getTime())) {
        checkInAt = parsedCheckIn
      }
    }

    await prisma.$transaction(async tx => {
      await tx.sessionAttendance.upsert({
        where: {
          sessionId_participantId: {
            sessionId: sess.id,
            participantId: part.id
          }
        },
        create: {
          sessionId: sess.id,
          participantId: part.id,
          status: dbAttStatus,
          method: dbMethod,
          checkInAt,
          notes: notesText || null,
          recordedById: actorId ?? null
        },
        update: {
          status: dbAttStatus,
          method: dbMethod,
          checkInAt,
          notes: notesText || null,
          recordedById: actorId ?? null
        }
      })

      if (rec.status === 'present' || rec.status === 'late') {
        await tx.trainingParticipant.update({
          where: { id: part.id },
          data: { attendanceStatus: ParticipantAttendanceStatus.ATTENDED }
        })
      }

      await tx.trainingHistory.create({
        data: {
          trainingId: existing.id,
          action: TrainingHistoryAction.ATTENDANCE_RECORDED,
          previousValue: {
            _module: 'Presensi',
            _action:
              actionType === 'toggle_excuse_verification'
                ? 'Verifikasi izin diperbarui'
                : 'Koreksi presensi sesi'
          },
          newValue: {
            _module: 'Presensi',
            _action:
              actionType === 'toggle_excuse_verification'
                ? 'Verifikasi izin diperbarui'
                : 'Koreksi presensi sesi',
            status: rec.status
          },
          description: input.reason
            ? `Koreksi presensi ${rec.name} pada sesi "${sess.title}": ${input.reason}`
            : `Memperbarui presensi ${rec.name} (${rec.status}) pada sesi "${sess.title}".`,
          changedById: actorId ?? null,
          changedByName: actorName
        }
      })
    })

    return getTrainingDetailService(prisma, existing.id)
  }

  // 10. Toggle publikasi / landing page / pendaftaran dari Sidebar
  const nextFeatured =
    typeof input.isFeatured === 'boolean'
      ? input.isFeatured
      : existing.isFeatured

  const nextPublished =
    typeof input.isPublished === 'boolean'
      ? input.isPublished
      : nextFeatured && !existing.isPublished
        ? true
        : existing.isPublished

  const effectiveFeatured = nextPublished ? nextFeatured : false

  const nextRegistrationOpen =
    typeof input.registrationOpen === 'boolean'
      ? input.registrationOpen
      : existing.registrationOpen

  const nextStatus =
    nextPublished && existing.status === TrainingStatus.DRAFT
      ? TrainingStatus.OPEN
      : !nextPublished && existing.status === TrainingStatus.OPEN
        ? TrainingStatus.DRAFT
        : existing.status

  await prisma.$transaction(async tx => {
    await tx.training.update({
      where: { id: existing.id },
      data: {
        isPublished: nextPublished,
        isFeatured: effectiveFeatured,
        status: nextStatus,
        registrationOpen: nextRegistrationOpen,
        updatedById: actorId ?? existing.updatedById
      }
    })

    const actionEnum =
      nextPublished !== existing.isPublished
        ? nextPublished
          ? TrainingHistoryAction.PUBLISHED
          : TrainingHistoryAction.UNPUBLISHED
        : TrainingHistoryAction.UPDATED

    const changeDesc =
      typeof input.isFeatured === 'boolean' &&
      effectiveFeatured !== existing.isFeatured
        ? effectiveFeatured
          ? `Menampilkan pelatihan "${existing.title}" di Landing Page (Unggulan).`
          : `Menghapus pelatihan "${existing.title}" dari bagian unggulan Landing Page.`
        : `Pengaturan publikasi/pendaftaran "${existing.title}" diperbarui.`

    await tx.trainingHistory.create({
      data: {
        trainingId: existing.id,
        action: actionEnum,
        previousValue: {
          _module: 'Pelatihan',
          isPublished: existing.isPublished,
          isFeatured: existing.isFeatured,
          status: existing.status,
          registrationOpen: existing.registrationOpen
        },
        newValue: {
          _module: 'Pelatihan',
          isPublished: nextPublished,
          isFeatured: effectiveFeatured,
          status: nextStatus,
          registrationOpen: nextRegistrationOpen
        },
        description: changeDesc,
        changedById: actorId ?? null,
        changedByName: actorName
      }
    })
  })

  return getTrainingDetailService(prisma, existing.id)
}
