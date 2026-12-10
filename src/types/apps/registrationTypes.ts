export type RegistrationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'waitlisted'
  | 'cancelled'

export type DocumentVerificationStatus = 'pending' | 'approved' | 'rejected'

export type RegistrationHistoryAction =
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'waitlisted'
  | 'document_approved'
  | 'document_rejected'
  | 'note_added'
  | 'status_changed'

export type RegistrationParticipantInfo = {
  id: string
  publicId: string
  participantCode: string | null
  fullName: string
  email: string | null
  phone: string | null
  nik: string | null
  avatar: string | null
}

export type RegistrationDocumentType = {
  id: string
  registrationId: string
  documentType: string
  documentName: string
  fileName: string
  fileUrl: string
  verificationStatus: DocumentVerificationStatus
  verificationNotes: string | null
  uploadedAt: string
  reviewedAt: string | null
  reviewedById: string | null
}

export type RegistrationHistoryType = {
  id: string
  registrationId: string
  action: RegistrationHistoryAction
  previousStatus?: RegistrationStatus | null
  newStatus?: RegistrationStatus | null
  description: string
  notes?: string | null
  changedById?: string | null
  changedByName: string
  changedAt: string
}

export type TrainingRegistrationTableType = {
  id: string
  registrationCode: string
  trainingId: string
  trainingCode: string | null
  trainingName: string
  trainingBatch: string | null
  participant: RegistrationParticipantInfo
  registrationStatus: RegistrationStatus
  registeredAt: string
  reviewedAt: string | null
  reviewedById: string | null
  reviewedByName: string | null
  rejectionReason: string | null
  adminNotes: string | null
  documents: RegistrationDocumentType[]
  history: RegistrationHistoryType[]
  createdAt: string
  updatedAt: string
}
