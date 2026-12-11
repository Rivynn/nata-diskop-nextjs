import { prisma } from '@/libs/prisma'

export type VerifiedCertificatePayload = {
  id: string
  publicId: string
  certificateNumber: string
  status: 'ISSUED' | 'DRAFT' | 'REVOKED'
  issuedAt: string | null
  expiresAt: string | null
  revokedAt: string | null
  revokedReason: string | null
  printUrl: string | null
  institutionName: string
  applicationName: string
  participant: {
    fullName: string
    participantCode: string
    institution: string | null
  }
  training: {
    id: string
    code: string
    title: string
    batchLabel: string | null
    categoryName: string | null
    method: string
    level: string
    startDate: string | null
    endDate: string | null
  }
  assessment: {
    finalScore: number | null
    gradeLabel: string | null
    isPassed: boolean | null
  } | null
  issuedBy: {
    fullName: string
    nip: string | null
  } | null
}

export const CertificateVerifyService = {
  async findByCodeOrPublicId(rawCode: string): Promise<VerifiedCertificatePayload | null> {
    const cleanCode = decodeURIComponent(String(rawCode ?? '')).trim()
    if (!cleanCode) return null

    const whereBase = {
      training: {
        deletedAt: null
      }
    }

    const includeConfig = {
      participant: {
        include: {
          user: {
            include: {
              participantProfile: true
            }
          }
        }
      },
      training: {
        include: {
          category: {
            select: { name: true }
          }
        }
      },
      assessment: {
        select: {
          finalScore: true,
          gradeLabel: true,
          isPassed: true
        }
      },
      issuedBy: {
        select: {
          fullName: true,
          nip: true
        }
      }
    }

    const [firstMatch, setting] = await Promise.all([
      prisma.trainingCertificate.findFirst({
        where: {
          ...whereBase,
          OR: [
            { publicId: cleanCode },
            { certificateNumber: cleanCode },
            { id: cleanCode }
          ]
        },
        include: includeConfig
      }),
      prisma.systemGeneralSetting.findUnique({
        where: { key: 'DEFAULT' }
      })
    ])

    let record = firstMatch
    if (!record && cleanCode.includes('-')) {
      record = await prisma.trainingCertificate.findFirst({
        where: {
          ...whereBase,
          certificateNumber: cleanCode.replace(/-/g, '/')
        },
        include: includeConfig
      })
    }

    if (!record) return null

    const profile = record.participant.user.participantProfile as
      | { participantCode?: string | null; institution?: string | null }
      | null
      | undefined

    return {
      id: record.id,
      publicId: record.publicId,
      certificateNumber: record.certificateNumber,
      status: record.status,
      issuedAt: record.issuedAt ? record.issuedAt.toISOString() : null,
      expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
      revokedAt: record.revokedAt ? record.revokedAt.toISOString() : null,
      revokedReason: record.revokedReason,
      printUrl:
        record.status === 'ISSUED'
          ? `/api/certificates/${encodeURIComponent(record.id)}/print`
          : null,
      institutionName: setting?.institutionName || 'DINAS KOPERASI DAN UMKM',
      applicationName: setting?.applicationName || 'PEMERINTAH KOTA BANJARBARU',
      participant: {
        fullName: record.participant.user.fullName,
        participantCode: profile?.participantCode || record.participant.id.slice(0, 8).toUpperCase(),
        institution: profile?.institution || null
      },
      training: {
        id: record.training.id,
        code: record.training.code,
        title: record.training.title,
        batchLabel: record.training.batchLabel,
        categoryName: record.training.category?.name ?? null,
        method: record.training.method,
        level: record.training.level,
        startDate: record.training.startDate ? record.training.startDate.toISOString() : null,
        endDate: record.training.endDate ? record.training.endDate.toISOString() : null
      },
      assessment: record.assessment
        ? {
          finalScore:
            record.assessment.finalScore != null ? Number(record.assessment.finalScore) : null,
          gradeLabel: record.assessment.gradeLabel,
          isPassed: record.assessment.isPassed
        }
        : null,
      issuedBy: record.issuedBy
        ? {
          fullName: record.issuedBy.fullName,
          nip: record.issuedBy.nip
        }
        : null
    }
  }
}
