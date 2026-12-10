import { prisma } from '@/libs/prisma'

export interface TrainerCertificateRow {
  id: string
  publicId: string
  certificateNumber: string
  status: 'DRAFT' | 'ISSUED' | 'REVOKED'
  statusLabel: string
  issuedAt: string
  expiresAt: string | null
  revokedAt: string | null
  revokedReason: string | null
  fileUrl: string | null
  fileName: string | null
  participantId: string
  participantName: string
  participantEmail: string | null
  participantAvatar: string | null
  participantCode: string | null
  participantInstitution: string | null
  trainingId: string
  trainingCode: string
  trainingTitle: string
  trainingBatch: string | null
  instructorRole: 'HEAD' | 'INSTRUCTOR'
  isLead: boolean
  finalScore: number | null
  gradeLabel: string | null
  isPassed: boolean | null
  issuedByName: string | null
  revokedByName: string | null
}

export interface TrainerCertificateSummary {
  total: number
  issued: number
  draft: number
  revoked: number
}

export interface TrainerCertificateCourseOption {
  id: string
  code: string
  title: string
}

const statusLabelMap: Record<'DRAFT' | 'ISSUED' | 'REVOKED', string> = {
  DRAFT: 'Draft',
  ISSUED: 'Terbit',
  REVOKED: 'Dicabut'
}

export class TrainerCertificateService {
  static async getCertificatesByUserId(userId: string) {
    const trainerProfile = await prisma.trainerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        trainingAssignments: {
          where: {
            training: {
              deletedAt: null
            }
          },
          select: {
            role: true,
            isLead: true,
            training: {
              select: {
                id: true,
                code: true,
                title: true,
                batchLabel: true
              }
            }
          }
        }
      }
    })

    if (!trainerProfile) {
      return {
        success: false as const,
        statusCode: 403,
        message: 'Akses ditolak. Profil instruktur tidak ditemukan.'
      }
    }

    const assignmentMap = new Map(
      trainerProfile.trainingAssignments.map(a => [
        a.training.id,
        {
          role: a.role,
          isLead: a.isLead,
          training: a.training
        }
      ])
    )

    const trainingIds = Array.from(assignmentMap.keys())

    const courses: TrainerCertificateCourseOption[] = trainerProfile.trainingAssignments.map(a => ({
      id: a.training.id,
      code: a.training.code,
      title: a.training.title
    }))

    if (trainingIds.length === 0) {
      return {
        success: true as const,
        statusCode: 200,
        data: {
          summary: { total: 0, issued: 0, draft: 0, revoked: 0 },
          courses: [],
          certificates: []
        }
      }
    }

    const certificates = await prisma.trainingCertificate.findMany({
      where: {
        trainingId: { in: trainingIds }
      },
      orderBy: {
        issuedAt: 'desc'
      },
      select: {
        id: true,
        publicId: true,
        certificateNumber: true,
        status: true,
        issuedAt: true,
        expiresAt: true,
        revokedAt: true,
        revokedReason: true,
        fileUrl: true,
        fileName: true,
        trainingId: true,
        participant: {
          select: {
            id: true,
            user: {
              select: {
                fullName: true,
                email: true,
                profile: {
                  select: {
                    avatarUrl: true
                  }
                },
                participantProfile: {
                  select: {
                    participantCode: true,
                    institution: true
                  }
                }
              }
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
            fullName: true
          }
        },
        revokedBy: {
          select: {
            fullName: true
          }
        }
      }
    })

    const rows: TrainerCertificateRow[] = certificates.map(cert => {
      const assign = assignmentMap.get(cert.trainingId)!
      return {
        id: cert.id,
        publicId: cert.publicId,
        certificateNumber: cert.certificateNumber,
        status: cert.status,
        statusLabel: statusLabelMap[cert.status],
        issuedAt: cert.issuedAt.toISOString(),
        expiresAt: cert.expiresAt ? cert.expiresAt.toISOString() : null,
        revokedAt: cert.revokedAt ? cert.revokedAt.toISOString() : null,
        revokedReason: cert.revokedReason,
        fileUrl: cert.fileUrl,
        fileName: cert.fileName,
        participantId: cert.participant.id,
        participantName: cert.participant.user.fullName,
        participantEmail: cert.participant.user.email ?? null,
        participantAvatar: cert.participant.user.profile?.avatarUrl ?? null,
        participantCode: cert.participant.user.participantProfile?.participantCode ?? null,
        participantInstitution: cert.participant.user.participantProfile?.institution ?? null,
        trainingId: assign.training.id,
        trainingCode: assign.training.code,
        trainingTitle: assign.training.title,
        trainingBatch: assign.training.batchLabel,
        instructorRole: assign.role,
        isLead: assign.isLead,
        finalScore: cert.assessment?.finalScore !== null && cert.assessment?.finalScore !== undefined
          ? Number(cert.assessment.finalScore)
          : null,
        gradeLabel: cert.assessment?.gradeLabel ?? null,
        isPassed: cert.assessment?.isPassed ?? null,
        issuedByName: cert.issuedBy?.fullName ?? null,
        revokedByName: cert.revokedBy?.fullName ?? null
      }
    })

    const summary: TrainerCertificateSummary = {
      total: rows.length,
      issued: rows.filter(r => r.status === 'ISSUED').length,
      draft: rows.filter(r => r.status === 'DRAFT').length,
      revoked: rows.filter(r => r.status === 'REVOKED').length
    }

    return {
      success: true as const,
      statusCode: 200,
      data: {
        summary,
        courses,
        certificates: rows
      }
    }
  }
}
