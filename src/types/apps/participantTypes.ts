export type ParticipantVerificationLabel =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'

export type UserAccountStatusLabel =
  | 'ACTIVE'
  | 'PENDING'
  | 'INACTIVE'
  | 'SUSPENDED'

export type ParticipantListItemType = {
  id: string
  publicId: string
  participantCode: string | null
  fullName: string
  username: string | null
  email: string | null
  phone: string | null
  nik: string | null
  avatarUrl: string | null
  institution: string | null
  education: string | null
  major: string | null
  graduationYear: string | null
  occupation: string | null
  businessName: string | null
  businessField: string | null
  interest: string | null
  purpose: string | null
  motivation: string | null
  batchLabel: string | null
  notes: string | null
  verificationStatus: ParticipantVerificationLabel
  verificationNotes: string | null
  verifiedAt: string | null
  userStatus: UserAccountStatusLabel
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type ParticipantsType = ParticipantListItemType

export type ParticipantsTypeWithAction = ParticipantsType & {
  action?: string
}

export type ParticipantSummaryStats = {
  total: number
  pending: number
  verified: number
  rejected: number
}

export type ParticipantVerificationPayload = {
  verificationStatus: ParticipantVerificationLabel
  verificationNotes?: string | null
  activateAccount?: boolean
}

export type ParticipantUpsertInput = {
  fullName?: string
  username?: string | null
  email?: string | null
  phone?: string | null
  nik?: string | null
  avatarUrl?: string | null
  participantCode?: string | null
  institution?: string | null
  education?: string | null
  major?: string | null
  graduationYear?: string | null
  occupation?: string | null
  companyName?: string | null
  position?: string | null
  businessName?: string | null
  businessField?: string | null
  interest?: string | null
  purpose?: string | null
  motivation?: string | null
  batchLabel?: string | null
  notes?: string | null
  verificationStatus?: ParticipantVerificationLabel
  verificationNotes?: string | null
  userStatus?: UserAccountStatusLabel
  isActive?: boolean
}

// Training Registration (kompatibilitas komponen pendaftaran pelatihan)
export type TrainingRegistrationType = {
  id: number | string
  registrationCode: string

  // Relations
  participantId: number | string
  trainingId: string

  // Registration Information
  batch: string
  registrationStatus:
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'waitlisted'
    | 'cancelled'
  registeredAt: string

  // Training Progress
  trainingStatus: 'not_started' | 'ongoing' | 'completed'
  resultStatus: 'not_assessed' | 'passed' | 'failed'

  // Additional Information
  notes?: string

  // Timestamps
  createdAt: string
  updatedAt: string
}

export type TrainingRegistrationFormType = Omit<
  TrainingRegistrationType,
  'id' | 'registrationCode' | 'createdAt' | 'updatedAt'
>
