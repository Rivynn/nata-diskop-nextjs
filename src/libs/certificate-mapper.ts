import type {
  CertificateStatus,
  CertificateType
} from '@/types/apps/certificateTypes'

export function normalizeCertificateStatus(raw: unknown): CertificateStatus {
  const val = String(raw ?? '').toUpperCase()

  if (val === 'ISSUED') return 'issued'
  if (val === 'REVOKED') return 'revoked'

  return 'pending' // DRAFT di Prisma -> 'pending' di UI
}

export function mapCertificateRecord(record: any): CertificateType {
  const trainingParticipant = record.participant ?? {}
  const user = trainingParticipant.user ?? {}
  const participantProfile = user.participantProfile ?? {}
  const training = record.training ?? {}
  const issuer = record.issuedBy ?? null

  const metadata =
    record.metadata && typeof record.metadata === 'object'
      ? (record.metadata as Record<string, unknown>)
      : {}

  const certNumber: string | null =
    record.status === 'DRAFT' && String(record.certificateNumber ?? '').startsWith('DRAFT-')
      ? null
      : (record.certificateNumber ?? null)

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, '') || ''

  const codeSegment =
    record.publicId || (certNumber ? certNumber.replace(/\//g, '-') : '')

  const verificationUrl =
    typeof metadata.verificationUrl === 'string' && metadata.verificationUrl
      ? metadata.verificationUrl
      : codeSegment
        ? `${baseUrl}/verify/certificate/${encodeURIComponent(codeSegment)}`
        : null

  const adminNotes =
    record.status === 'REVOKED' && record.revokedReason
      ? record.revokedReason
      : typeof metadata.adminNotes === 'string'
        ? metadata.adminNotes
        : null

  return {
    id: record.id,
    certificateNumber: certNumber,
    participant: {
      id: trainingParticipant.id ?? record.participantId,
      participantCode:
        participantProfile.participantCode ??
        `PST-${String(user.publicId ?? trainingParticipant.id ?? '').slice(0, 6).toUpperCase()}`,
      fullName: user.fullName ?? 'Peserta',
      email: user.email ?? '-',
      institution:
        participantProfile.institution ??
        participantProfile.companyName ??
        '-'
    },
    training: {
      trainingId: String(training.id ?? record.trainingId ?? ''),
      trainingName: training.title ?? 'Pelatihan',
      trainingBatch: training.batchLabel ?? training.code ?? '-',
      startDate: new Date(training.startDate).toISOString(),
      endDate: new Date(training.endDate).toISOString()
    },
    status: normalizeCertificateStatus(record.status),
    issuedAt:
      record.status === 'DRAFT' || !record.issuedAt
        ? null
        : new Date(record.issuedAt).toISOString(),
    issuedBy: issuer?.fullName ?? null,
    fileUrl: record.fileUrl ?? null,
    verificationUrl,
    adminNotes,
    updatedAt: record.updatedAt
      ? new Date(record.updatedAt).toISOString()
      : new Date().toISOString()
  }
}
