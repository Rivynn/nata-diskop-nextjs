import {
  CertificateStatus,
  type PrismaClient
} from '@/generated/prisma/client'

type CertificateSeedSpec = {
  certificateNumber: string
  status: CertificateStatus
  issuedAt: Date
  expiresAt?: Date | null
  revokedAt?: Date | null
  revokedReason?: string | null
  fileUrl?: string | null
  fileName?: string | null
  adminNotes?: string | null
  verificationUrl?: string | null
}

const CERTIFICATE_SPECS: CertificateSeedSpec[] = [
  {
    certificateNumber: 'CERT/2026/00101',
    status: CertificateStatus.ISSUED,
    issuedAt: new Date('2026-08-10T09:00:00.000Z'),
    expiresAt: new Date('2029-08-10T09:00:00.000Z'),
    fileUrl: '/uploads/certificates/CERT-2026-00101.pdf',
    fileName: 'Sertifikat-CERT-2026-00101.pdf',
    adminNotes: 'Lulus seluruh modul dan proyek akhir dengan sangat baik.',
    verificationUrl: 'https://verify.nata.id/cert/CERT-2026-00101'
  },
  {
    certificateNumber: 'CERT/2026/00102',
    status: CertificateStatus.ISSUED,
    issuedAt: new Date('2026-08-10T09:15:00.000Z'),
    expiresAt: new Date('2029-08-10T09:15:00.000Z'),
    fileUrl: '/uploads/certificates/CERT-2026-00102.pdf',
    fileName: 'Sertifikat-CERT-2026-00102.pdf',
    adminNotes: 'Terverifikasi oleh panitia pelatihan.',
    verificationUrl: 'https://verify.nata.id/cert/CERT-2026-00102'
  },
  {
    certificateNumber: 'DRAFT-2026-00201',
    status: CertificateStatus.DRAFT,
    issuedAt: new Date('2026-08-22T08:00:00.000Z'),
    fileUrl: null,
    fileName: null,
    adminNotes: 'Menunggu tanda tangan digital penanggung jawab program.'
  },
  {
    certificateNumber: 'CERT/2026/00202',
    status: CertificateStatus.ISSUED,
    issuedAt: new Date('2026-08-24T10:30:00.000Z'),
    expiresAt: new Date('2029-08-24T10:30:00.000Z'),
    fileUrl: '/uploads/certificates/CERT-2026-00202.pdf',
    fileName: 'Sertifikat-CERT-2026-00202.pdf',
    adminNotes: 'Nilai praktik basis data memenuhi standar kelulusan.',
    verificationUrl: 'https://verify.nata.id/cert/CERT-2026-00202'
  },
  {
    certificateNumber: 'DRAFT-2026-00301',
    status: CertificateStatus.DRAFT,
    issuedAt: new Date('2026-10-20T08:00:00.000Z'),
    fileUrl: null,
    fileName: null,
    adminNotes: 'Menunggu rekap akhir penilaian sesi berjalan.'
  },
  {
    certificateNumber: 'CERT/2026/00109',
    status: CertificateStatus.REVOKED,
    issuedAt: new Date('2026-08-10T09:30:00.000Z'),
    revokedAt: new Date('2026-09-02T14:00:00.000Z'),
    revokedReason: 'Dibatalkan karena ketidaksesuaian data administrasi peserta.',
    fileUrl: null,
    fileName: null,
    adminNotes: 'Dibatalkan karena ketidaksesuaian data administrasi peserta.',
    verificationUrl: 'https://verify.nata.id/cert/CERT-2026-00109'
  }
]

export async function seedCertificates(prisma: PrismaClient, maxItems = 6) {
  const participants = await prisma.trainingParticipant.findMany({
    where: {
      training: { deletedAt: null }
    },
    include: {
      user: { select: { id: true, fullName: true } },
      training: { select: { id: true, code: true, title: true } },
      assessments: {
        select: { id: true },
        take: 1
      }
    },
    orderBy: { joinedAt: 'asc' },
    take: Math.max(1, Math.min(maxItems, CERTIFICATE_SPECS.length))
  })

  if (participants.length === 0) {
    console.log('⚠️ Skipped certificates seed: no training participants found')
    return
  }

  const issuer = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      isActive: true,
      roles: {
        some: {
          role: { panel: 'ADMIN' }
        }
      }
    },
    select: { id: true }
  })

  let seededCount = 0

  for (let i = 0; i < participants.length; i += 1) {
    const participant = participants[i]
    const spec = CERTIFICATE_SPECS[i % CERTIFICATE_SPECS.length]
    const isIssuedOrRevoked = spec.status !== CertificateStatus.DRAFT
    const isRevoked = spec.status === CertificateStatus.REVOKED

    await prisma.trainingCertificate.upsert({
      where: {
        trainingId_participantId: {
          trainingId: participant.trainingId,
          participantId: participant.id
        }
      },
      update: {
        certificateNumber: spec.certificateNumber,
        assessmentId: participant.assessments[0]?.id ?? null,
        status: spec.status,
        issuedAt: spec.issuedAt,
        expiresAt: spec.expiresAt ?? null,
        revokedAt: isRevoked ? (spec.revokedAt ?? new Date()) : null,
        revokedReason: isRevoked ? (spec.revokedReason ?? null) : null,
        fileUrl: spec.fileUrl ?? null,
        fileName: spec.fileName ?? null,
        issuedById: isIssuedOrRevoked ? (issuer?.id ?? null) : null,
        revokedById: isRevoked ? (issuer?.id ?? null) : null,
        metadata: {
          adminNotes: spec.adminNotes ?? null,
          ...(spec.verificationUrl
            ? { verificationUrl: spec.verificationUrl }
            : {})
        }
      },
      create: {
        certificateNumber: spec.certificateNumber,
        trainingId: participant.trainingId,
        participantId: participant.id,
        assessmentId: participant.assessments[0]?.id ?? null,
        status: spec.status,
        issuedAt: spec.issuedAt,
        expiresAt: spec.expiresAt ?? null,
        revokedAt: isRevoked ? (spec.revokedAt ?? new Date()) : null,
        revokedReason: isRevoked ? (spec.revokedReason ?? null) : null,
        fileUrl: spec.fileUrl ?? null,
        fileName: spec.fileName ?? null,
        issuedById: isIssuedOrRevoked ? (issuer?.id ?? null) : null,
        revokedById: isRevoked ? (issuer?.id ?? null) : null,
        metadata: {
          adminNotes: spec.adminNotes ?? null,
          ...(spec.verificationUrl
            ? { verificationUrl: spec.verificationUrl }
            : {})
        }
      }
    })

    seededCount += 1
  }

  console.log(`✅ Seeded ${seededCount} training certificates`)
}
